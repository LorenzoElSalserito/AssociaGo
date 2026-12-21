package com.associago.config;

import com.associago.shared.i18n.LocalizedException;
import org.springframework.stereotype.Service;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;

/**
 * Database settings of the installation: what is configured, a connection probe
 * for a remote MariaDB and saving a new choice (B-24: the JDBC work lives here,
 * not in the controller). The saved password is never returned.
 */
@Service
public class DatabaseSettingsService {

    private static final String MARIADB = "MARIADB";
    private static final int VALID_TIMEOUT_SECONDS = 5;

    private final AppConfigManager manager;
    private final String activeType;

    public DatabaseSettingsService(AppConfigManager manager) {
        this.manager = manager;
        AppConfig config = manager.loadConfig();
        this.activeType = config.isConfigured() && MARIADB.equalsIgnoreCase(config.getDbType()) ? "mariadb" : "sqlite";
    }

    /** The configured settings for the renderer, without the password. */
    public Map<String, Object> view() {
        AppConfig config = manager.loadConfig();
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("activeType", activeType);
        result.put("useRemoteDb", MARIADB.equalsIgnoreCase(config.getDbType()));
        result.put("dbType", Objects.requireNonNullElse(config.getDbType(), "sqlite").toLowerCase());
        result.put("dbHost", Objects.requireNonNullElse(config.getDbHost(), ""));
        result.put("dbPort", Objects.requireNonNullElse(config.getDbPort(), "3306"));
        result.put("dbName", Objects.requireNonNullElse(config.getDbName(), ""));
        result.put("dbUser", Objects.requireNonNullElse(config.getDbUser(), ""));
        result.put("dbPassword", "");
        result.put("hasPassword", config.getDbPassword() != null && !config.getDbPassword().isEmpty());
        result.put("dbSsl", config.isDbSsl());
        return result;
    }

    /** Connects to the remote database and checks it can write, in a temporary table only. */
    public Map<String, Object> test(AppConfig input) throws SQLException {
        AppConfig config = withSavedPassword(input);
        try (Connection connection = DriverManager.getConnection(
                DatabaseConnectionSettings.url(config), config.getDbUser(), config.getDbPassword())) {
            if (!connection.isValid(VALID_TIMEOUT_SECONDS)) {
                throw new LocalizedException("db.connectionInvalid");
            }
            probeReadWrite(connection);
            return Map.of("connected", true,
                    "product", connection.getMetaData().getDatabaseProductName(),
                    "version", connection.getMetaData().getDatabaseProductVersion());
        }
    }

    /** Saves the choice; a remote database is tested first. Takes effect after a restart. */
    public Map<String, Object> save(AppConfig input) throws SQLException, java.io.IOException {
        AppConfig config = withSavedPassword(input);
        if (MARIADB.equalsIgnoreCase(config.getDbType())) {
            test(config);
        } else if (!"SQLITE".equalsIgnoreCase(config.getDbType())) {
            throw new LocalizedException("db.unsupportedType");
        }
        manager.saveConfig(config);
        return Map.of("saved", true, "restartRequired", true);
    }

    // The renderer never receives the saved password: an empty one means "keep it",
    // but only for the same server, database and user.
    private AppConfig withSavedPassword(AppConfig config) {
        if (config.getDbPassword() == null || config.getDbPassword().isEmpty()) {
            AppConfig saved = manager.loadConfig();
            if (Objects.equals(saved.getDbHost(), config.getDbHost())
                    && Objects.equals(saved.getDbUser(), config.getDbUser())
                    && Objects.equals(saved.getDbName(), config.getDbName())) {
                config.setDbPassword(saved.getDbPassword());
            }
        }
        return config;
    }

    private static void probeReadWrite(Connection connection) throws SQLException {
        try (Statement stmt = connection.createStatement()) {
            stmt.execute("CREATE TEMPORARY TABLE associago_connection_probe (value INTEGER)");
            stmt.executeUpdate("INSERT INTO associago_connection_probe VALUES (1)");
            try (var rows = stmt.executeQuery("SELECT value FROM associago_connection_probe")) {
                if (!rows.next() || rows.getInt(1) != 1) {
                    throw new LocalizedException("db.readWriteFailed");
                }
            }
            stmt.execute("DROP TEMPORARY TABLE associago_connection_probe");
        }
    }
}
