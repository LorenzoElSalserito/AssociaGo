package com.associago.backup;

import com.associago.shared.i18n.LocalizedException;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.sql.DataSource;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.Arrays;
import java.util.Properties;

/**
 * Database export and verified restore (B-10, TRD-SYN-003/004, TRD-DAT-040/041).
 *
 * <p>The export is a consistent snapshot taken by {@link BackupService}, never a copy of the
 * live file. The restore itself happens in the desktop app with the backend stopped; the
 * backend only checks the candidate file first: a real SQLite database that passes
 * {@code PRAGMA integrity_check}, written by AssociaGo (Flyway history present), with a
 * schema no newer than this version of the app. Older schemas are fine: Flyway upgrades
 * them at the next start, after its own pre-migration backup.
 */
@Service
public class DatabaseRestoreService {

    static final String PRE_RESTORE_PREFIX = "pre-restore_";
    static final int PRE_RESTORE_BACKUPS_KEPT = 5;
    private static final byte[] SQLITE_MAGIC = "SQLite format 3\0".getBytes(StandardCharsets.US_ASCII);

    private final DataSource dataSource;
    private final BackupService backupService;
    private final Flyway flyway;
    private final Path dataPath;

    public DatabaseRestoreService(DataSource dataSource, BackupService backupService, Flyway flyway,
                                  @Value("${associago.data.path}") String dataPath) {
        this.dataSource = dataSource;
        this.backupService = backupService;
        this.flyway = flyway;
        this.dataPath = Path.of(dataPath).toAbsolutePath().normalize();
    }

    /** Outcome of a successful check, shown to the user before confirming. */
    public record RestoreCheck(String schemaVersion, String appSchemaVersion, long associations, long people) {
    }

    /** A consistent snapshot to download: the caller deletes the file once it is sent. */
    public Path exportSnapshot() throws IOException {
        return Path.of(backupService.createBackup("export_"));
    }

    /** Copy of the current data taken just before a restore, kept with the last few. */
    public Path preRestoreBackup() throws IOException {
        requireSqlite();
        String path = backupService.createBackup(PRE_RESTORE_PREFIX);
        backupService.pruneBackups(PRE_RESTORE_PREFIX, PRE_RESTORE_BACKUPS_KEPT);
        return Path.of(path);
    }

    /**
     * Checks a candidate database. Only files inside the data folder are accepted: the
     * desktop app first copies the chosen file there, so the file checked is the file restored.
     */
    public RestoreCheck check(String candidatePath) {
        requireSqlite();
        Path candidate = resolveInsideDataFolder(candidatePath);
        if (!Files.isRegularFile(candidate) || !hasSqliteHeader(candidate)) {
            throw new LocalizedException("backup.restoreInvalidFile");
        }
        Properties readOnly = new Properties();
        readOnly.setProperty("open_mode", "1"); // SQLITE_OPEN_READONLY: the check never writes
        try (Connection connection = DriverManager.getConnection("jdbc:sqlite:" + candidate, readOnly);
             Statement statement = connection.createStatement()) {
            try (ResultSet integrity = statement.executeQuery("PRAGMA integrity_check")) {
                if (!integrity.next() || !"ok".equalsIgnoreCase(integrity.getString(1))) {
                    throw new LocalizedException("backup.restoreCorrupt");
                }
            }
            if (!tableExists(statement, "flyway_schema_history") || !tableExists(statement, "associations")) {
                throw new LocalizedException("backup.restoreNotAssociaGo");
            }
            String version = schemaVersion(statement);
            String appVersion = appSchemaVersion();
            if (compareVersions(version, appVersion) > 0) {
                throw new LocalizedException("backup.restoreNewerSchema", version, appVersion);
            }
            long associations = count(statement, "associations");
            long people = tableExists(statement, "users") ? count(statement, "users") : 0;
            return new RestoreCheck(version, appVersion, associations, people);
        } catch (SQLException e) {
            throw new LocalizedException("backup.restoreCorrupt");
        }
    }

    /** The SQLite file in use, which the desktop app replaces with the backend stopped. */
    public Path activeDatabaseFile() {
        try (Connection connection = dataSource.getConnection()) {
            String url = connection.getMetaData().getURL();
            if (!url.startsWith("jdbc:sqlite:")) {
                throw new LocalizedException("backup.restoreSqliteOnly");
            }
            String file = url.substring("jdbc:sqlite:".length());
            int query = file.indexOf('?');
            return Path.of(query >= 0 ? file.substring(0, query) : file).toAbsolutePath().normalize();
        } catch (SQLException e) {
            throw new IllegalStateException("Database unavailable", e);
        }
    }

    private void requireSqlite() {
        try (Connection connection = dataSource.getConnection()) {
            if (!connection.getMetaData().getURL().startsWith("jdbc:sqlite:")) {
                throw new LocalizedException("backup.restoreSqliteOnly");
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Database unavailable", e);
        }
    }

    private Path resolveInsideDataFolder(String candidatePath) {
        if (candidatePath == null || candidatePath.isBlank()) {
            throw new LocalizedException("backup.restoreInvalidFile");
        }
        Path candidate = Path.of(candidatePath).toAbsolutePath().normalize();
        if (!candidate.startsWith(dataPath)) {
            throw new LocalizedException("backup.restoreInvalidFile");
        }
        return candidate;
    }

    private static boolean hasSqliteHeader(Path file) {
        try (InputStream in = Files.newInputStream(file)) {
            return Arrays.equals(in.readNBytes(SQLITE_MAGIC.length), SQLITE_MAGIC);
        } catch (IOException e) {
            return false;
        }
    }

    private static boolean tableExists(Statement statement, String table) throws SQLException {
        try (ResultSet rows = statement.executeQuery(
                "SELECT count(*) FROM sqlite_master WHERE type = 'table' AND name = '" + table + "'")) {
            return rows.next() && rows.getLong(1) > 0;
        }
    }

    private static long count(Statement statement, String table) throws SQLException {
        try (ResultSet rows = statement.executeQuery("SELECT count(*) FROM " + table)) {
            return rows.next() ? rows.getLong(1) : 0;
        }
    }

    // Highest successful versioned migration of the candidate.
    private static String schemaVersion(Statement statement) throws SQLException {
        String highest = "0";
        try (ResultSet rows = statement.executeQuery(
                "SELECT version FROM flyway_schema_history WHERE success = 1 AND version IS NOT NULL")) {
            while (rows.next()) {
                String version = rows.getString(1);
                if (compareVersions(version, highest) > 0) {
                    highest = version;
                }
            }
        }
        return highest;
    }

    // Highest migration this version of the app knows, applied or not.
    private String appSchemaVersion() {
        String highest = "0";
        for (MigrationInfo info : flyway.info().all()) {
            if (info.getVersion() != null && compareVersions(info.getVersion().getVersion(), highest) > 0) {
                highest = info.getVersion().getVersion();
            }
        }
        return highest;
    }

    static int compareVersions(String left, String right) {
        String[] a = left.split("\\.");
        String[] b = right.split("\\.");
        for (int i = 0; i < Math.max(a.length, b.length); i++) {
            long x = i < a.length ? parse(a[i]) : 0;
            long y = i < b.length ? parse(b[i]) : 0;
            if (x != y) {
                return Long.compare(x, y);
            }
        }
        return 0;
    }

    private static long parse(String part) {
        try {
            return Long.parseLong(part);
        } catch (NumberFormatException e) {
            return 0;
        }
    }
}
