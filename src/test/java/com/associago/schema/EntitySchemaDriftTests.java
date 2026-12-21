package com.associago.schema;

import jakarta.persistence.EntityManagerFactory;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.hibernate.persister.entity.AbstractEntityPersister;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.io.File;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * B-18 / BACKEND_SCHEMA S-09: a column that is NOT NULL without a default and
 * that no entity maps makes every JPA insert into its table fail. This guard
 * compares the migrated SQLite schema with the Hibernate mappings.
 */
@SpringBootTest
class EntitySchemaDriftTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired private EntityManagerFactory emf;
    @Autowired private JdbcTemplate jdbc;

    @Test
    void everyRequiredColumnIsMappedByAnEntity() {
        Map<String, Set<String>> mapped = new HashMap<>();
        emf.unwrap(SessionFactoryImplementor.class).getMappingMetamodel().forEachEntityDescriptor(descriptor -> {
            if (!(descriptor instanceof AbstractEntityPersister persister)) {
                return;
            }
            Set<String> columns = mapped.computeIfAbsent(unquote(persister.getTableName()), t -> new HashSet<>());
            for (String id : persister.getIdentifierColumnNames()) {
                columns.add(unquote(id));
            }
            for (int i = 0; i < persister.getPropertyNames().length; i++) {
                for (String column : persister.getPropertyColumnNames(i)) {
                    columns.add(unquote(column));
                }
            }
        });
        assertThat(mapped).isNotEmpty();

        List<String> unmapped = new ArrayList<>();
        mapped.forEach((table, columns) -> jdbc.query("PRAGMA table_info('" + table + "')", rs -> {
            boolean required = rs.getInt("notnull") == 1 && rs.getString("dflt_value") == null && rs.getInt("pk") == 0;
            String column = rs.getString("name").toLowerCase(Locale.ROOT);
            if (required && !columns.contains(column)) {
                unmapped.add(table + "." + column);
            }
        }));
        assertThat(unmapped).as("NOT NULL columns without default that no entity writes").isEmpty();
    }

    private static String unquote(String name) {
        return name.replace("`", "").replace("\"", "").toLowerCase(Locale.ROOT);
    }
}
