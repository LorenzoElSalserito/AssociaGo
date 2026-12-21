package com.associago.association;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * S-04 / B-07: the Association entity is nested in membership responses
 * (UserAssociation), so its secrets must never be serialised.
 */
class AssociationSecretsNotSerializedTests {

    @Test
    void passwordHashAndRemoteDatabasePasswordStayOutOfJson() throws Exception {
        Association association = new Association();
        association.setName("Circolo");
        association.setPassword("$2a$10$hash-that-must-not-leak");
        association.setDbPassword("remote-db-secret");
        association.setDbUser("dbuser");

        String json = new ObjectMapper().registerModule(new JavaTimeModule()).writeValueAsString(association);

        assertThat(json).contains("\"name\":\"Circolo\"")
                .doesNotContain("hash-that-must-not-leak").doesNotContain("remote-db-secret")
                .doesNotContain("\"password\"").doesNotContain("\"dbPassword\"");
    }
}
