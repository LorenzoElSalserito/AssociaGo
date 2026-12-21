package com.associago.shared.secret;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Locale;

/**
 * Encrypts, once, the secrets that older versions stored as plain text in the database
 * (ADR-017, B-07). Nothing is deleted: every value stays, encrypted. Columns that do not
 * exist in this schema are skipped, so the sweep is safe on SQLite and MariaDB alike.
 */
@Component
public class SecretsAtRestSweep {

    /** Table and column of every secret kept in the database, in use or orphaned. */
    static final List<String[]> SECRET_COLUMNS = List.of(
            new String[] {"associations", "db_password"},
            new String[] {"sync_config", "remote_password"},
            new String[] {"association_db_configs", "password"},
            new String[] {"association_settings", "smtp_password"});

    private static final Logger LOGGER = LoggerFactory.getLogger(SecretsAtRestSweep.class);
    private final JdbcTemplate jdbc;
    private final SecretCipher cipher;

    public SecretsAtRestSweep(JdbcTemplate jdbc, SecretCipher cipher) {
        this.jdbc = jdbc;
        this.cipher = cipher;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        try {
            int encrypted = sweep();
            if (encrypted > 0) {
                LOGGER.info("Secrets at rest: {} plain-text value(s) encrypted", encrypted);
            }
        } catch (RuntimeException e) {
            // Never block the start: the values stay readable and the sweep runs again next time.
            LOGGER.warn("Secrets at rest: sweep not completed ({})", e.getMessage());
        }
    }

    /** Encrypts every plain-text secret still in the database and returns how many were changed. */
    public int sweep() {
        int changed = 0;
        for (String[] target : SECRET_COLUMNS) {
            if (!columnExists(target[0], target[1])) {
                continue;
            }
            String table = target[0];
            String column = target[1];
            List<String> plain = jdbc.queryForList("SELECT DISTINCT " + column + " FROM " + table + " WHERE "
                    + column + " IS NOT NULL AND " + column + " <> '' AND " + column + " NOT LIKE 'enc:v1:%'", String.class);
            for (String value : plain) {
                changed += jdbc.update("UPDATE " + table + " SET " + column + " = ? WHERE " + column + " = ?",
                        cipher.encrypt(value), value);
            }
        }
        return changed;
    }

    private boolean columnExists(String table, String column) {
        Boolean exists = jdbc.execute((Connection connection) -> {
            DatabaseMetaData meta = connection.getMetaData();
            for (String name : List.of(table, table.toUpperCase(Locale.ROOT))) {
                try (ResultSet columns = meta.getColumns(connection.getCatalog(), null, name, null)) {
                    while (columns.next()) {
                        if (column.equalsIgnoreCase(columns.getString("COLUMN_NAME"))) {
                            return true;
                        }
                    }
                } catch (SQLException e) {
                    return false;
                }
            }
            return false;
        });
        return Boolean.TRUE.equals(exists);
    }
}
