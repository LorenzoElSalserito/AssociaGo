package com.associago.shared.secret;

import com.associago.association.Association;
import com.associago.association.repository.AssociationRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.io.File;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** B-07 / ADR-017: plain-text secrets left in the database are encrypted in place, none lost. */
@SpringBootTest
class SecretsAtRestSweepTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired
    JdbcTemplate jdbc;
    @Autowired
    SecretsAtRestSweep sweep;
    @Autowired
    SecretCipher cipher;
    @Autowired
    AssociationRepository associations;

    @Test
    void plainTextSecretsAreEncryptedInPlaceAndStillRead() {
        Association association = new Association();
        association.setName("Circolo segreti");
        association.setSlug("circolo-segreti-" + UUID.randomUUID());
        association.setEmail("segreti@example.invalid");
        association.setDbPassword("Through-The-Entity");
        Long id = associations.saveAndFlush(association).getId();
        try {
            String written = jdbc.queryForObject("SELECT db_password FROM associations WHERE id = ?", String.class, id);
            assertThat(written).startsWith(SecretCipher.PREFIX).doesNotContain("Through-The-Entity");

            // A value written as plain text by an older version.
            jdbc.update("UPDATE associations SET db_password = 'Legacy-Plain' WHERE id = ?", id);
            assertThat(associations.findById(id).orElseThrow().getDbPassword()).isEqualTo("Legacy-Plain");
            assertThat(sweep.sweep()).isGreaterThanOrEqualTo(1);
            String swept = jdbc.queryForObject("SELECT db_password FROM associations WHERE id = ?", String.class, id);
            assertThat(swept).startsWith(SecretCipher.PREFIX);
            assertThat(cipher.decrypt(swept)).isEqualTo("Legacy-Plain");
            assertThat(sweep.sweep()).isZero();
        } finally {
            jdbc.update("DELETE FROM associations WHERE id = ?", id);
        }
    }
}
