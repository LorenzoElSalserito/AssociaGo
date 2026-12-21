package com.associago.config;

import com.associago.backup.BackupService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.callback.Callback;
import org.flywaydb.core.api.callback.Context;
import org.flywaydb.core.api.callback.Event;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/** Retries of a failing upgrade, errors that are not exceptions, and who may read a backup. */
class UpgradeRetryTests {

    private static Flyway flyway(DriverManagerDataSource dataSource, Path migrations, String target, Callback... callbacks) {
        var configuration = Flyway.configure().dataSource(dataSource).locations("filesystem:" + migrations)
                .baselineOnMigrate(true).callbacks(callbacks);
        if (target != null) {
            configuration.target(target);
        }
        return configuration.load();
    }

    private static Path migrations(Path dir, String failing) throws Exception {
        Path migrations = Files.createDirectories(dir.resolve("migrations"));
        Files.writeString(migrations.resolve("V1__people.sql"),
                "CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL);\n"
                        + "INSERT INTO people VALUES (1, 'Anna'), (2, 'Bruno');\n");
        Files.writeString(migrations.resolve("V2__change.sql"), "UPDATE people SET name = 'changed';\n" + failing);
        return migrations;
    }

    private static List<Path> preMigrationBackups(Path dataPath) throws Exception {
        try (var files = Files.list(dataPath.resolve("backups"))) {
            return files.filter(file -> file.getFileName().toString().startsWith(FlywayConfig.PRE_MIGRATION_PREFIX)).toList();
        }
    }

    @Test
    void manyRetriesNeverPruneTheFirstBackupAndSuccessForgetsIt(@TempDir Path dataPath) throws Exception {
        var dataSource = new DriverManagerDataSource("jdbc:sqlite:" + dataPath.resolve("associago.db"));
        Path migrations = migrations(dataPath, "INSERT INTO missing_table VALUES (1);\n");
        flyway(dataSource, migrations, "1").migrate();
        var backups = new BackupService(dataSource, dataPath.toString());

        for (int attempt = 0; attempt < FlywayConfig.PRE_MIGRATION_BACKUPS_KEPT + 3; attempt++) {
            assertThatThrownBy(() -> FlywayConfig.upgrade(flyway(dataSource, migrations, null), backups, dataPath))
                    .isInstanceOf(RuntimeException.class);
        }

        Path first = UpgradeInProgress.firstBackup(dataPath);
        assertThat(first).isNotNull().exists();
        assertThat(preMigrationBackups(dataPath)).contains(first).hasSizeLessThanOrEqualTo(FlywayConfig.PRE_MIGRATION_BACKUPS_KEPT + 1);
        assertThat(new JdbcTemplate(new DriverManagerDataSource("jdbc:sqlite:" + first))
                .queryForList("SELECT name FROM people ORDER BY id", String.class)).containsExactly("Anna", "Bruno");

        // The upgrade finally works: the marker goes, the first backup becomes an ordinary one.
        Files.writeString(migrations.resolve("V2__change.sql"), "UPDATE people SET name = 'changed';\n");
        FlywayConfig.upgrade(flyway(dataSource, migrations, null), backups, dataPath);
        assertThat(UpgradeInProgress.file(dataPath)).doesNotExist();
        assertThat(StartupFailure.file(dataPath)).doesNotExist();
    }

    @Test
    void anErrorDuringTheMigrationIsReportedToo(@TempDir Path dataPath) throws Exception {
        var dataSource = new DriverManagerDataSource("jdbc:sqlite:" + dataPath.resolve("associago.db"));
        Path migrations = migrations(dataPath, "");
        flyway(dataSource, migrations, "1").migrate();
        Callback exhausted = new Callback() {
            @Override public boolean supports(Event event, Context context) {
                return event == Event.BEFORE_MIGRATE;
            }
            @Override public boolean canHandleInTransaction(Event event, Context context) {
                return true;
            }
            @Override public void handle(Event event, Context context) {
                throw new OutOfMemoryError("simulated");
            }
            @Override public String getCallbackName() {
                return "exhausted";
            }
        };

        assertThatThrownBy(() -> FlywayConfig.upgrade(flyway(dataSource, migrations, null, exhausted),
                new BackupService(dataSource, dataPath.toString()), dataPath))
                .isInstanceOf(Error.class);

        JsonNode failure = new ObjectMapper().readTree(StartupFailure.file(dataPath).toFile());
        assertThat(failure.get("phase").asText()).isEqualTo("migration");
        assertThat(failure.get("error").asText()).contains("OutOfMemoryError");
        assertThat(Path.of(failure.get("backup").asText())).exists();
    }

    @Test
    void backupsAreReadableByTheOwnerOnly(@TempDir Path dataPath) throws Exception {
        assumeTrue(dataPath.getFileSystem().supportedFileAttributeViews().contains("posix"));
        var dataSource = new DriverManagerDataSource("jdbc:sqlite:" + dataPath.resolve("associago.db"));
        new JdbcTemplate(dataSource).execute("CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT)");
        new JdbcTemplate(dataSource).update("INSERT INTO people VALUES (1, 'Anna')");

        Path backup = Path.of(new BackupService(dataSource, dataPath.toString()).createBackup("manual_"));

        assertThat(PosixFilePermissions.toString(Files.getPosixFilePermissions(backup))).isEqualTo("rw-------");
        assertThat(PosixFilePermissions.toString(Files.getPosixFilePermissions(backup.getParent()))).isEqualTo("rwx------");
        assertThat(new JdbcTemplate(new DriverManagerDataSource("jdbc:sqlite:" + backup))
                .queryForObject("SELECT name FROM people", String.class)).isEqualTo("Anna");
    }
}
