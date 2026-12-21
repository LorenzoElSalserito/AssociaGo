package com.associago.config;

import com.associago.backup.BackupService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** A failed upgrade leaves the data as they were and tells the desktop app why, for its recovery window. */
class StartupFailureTests {

    private static Flyway flyway(DriverManagerDataSource dataSource, Path migrations, String target) {
        var configuration = Flyway.configure().dataSource(dataSource).locations("filesystem:" + migrations).baselineOnMigrate(true);
        if (target != null) { configuration.target(target); }
        return configuration.load();
    }

    private static Path migrations(Path dir, String failing) throws Exception {
        Path migrations = Files.createDirectories(dir.resolve("migrations"));
        Files.writeString(migrations.resolve("V1__people.sql"),
                "CREATE TABLE people (id INTEGER PRIMARY KEY, name TEXT NOT NULL);\n"
                        + "INSERT INTO people VALUES (1, 'Anna'), (2, 'Bruno');\n");
        Files.writeString(migrations.resolve("V2__change.sql"),
                "ALTER TABLE people ADD COLUMN nickname TEXT;\n"
                        + "UPDATE people SET name = 'changed';\n"
                        + "CREATE TABLE notes (id INTEGER PRIMARY KEY);\n"
                        + failing);
        return migrations;
    }

    @Test
    void failedMigrationIsRolledBackAndReportedWithItsBackup(@TempDir Path dataPath) throws Exception {
        var dataSource = new DriverManagerDataSource("jdbc:sqlite:" + dataPath.resolve("associago.db"));
        Path migrations = migrations(dataPath, "INSERT INTO missing_table VALUES (1);\n");
        flyway(dataSource, migrations, "1").migrate();

        assertThatThrownBy(() -> FlywayConfig.upgrade(flyway(dataSource, migrations, null), new BackupService(dataSource, dataPath.toString()), dataPath))
                .isInstanceOf(RuntimeException.class);

        // The failed migration left no trace: same version, same rows, no new column or table.
        JdbcTemplate jdbc = new JdbcTemplate(dataSource);
        assertThat(jdbc.queryForObject("SELECT max(version) FROM flyway_schema_history WHERE success = 1", String.class)).isEqualTo("1");
        assertThat(jdbc.queryForList("SELECT name FROM people ORDER BY id", String.class)).containsExactly("Anna", "Bruno");
        assertThat(jdbc.queryForList("SELECT name FROM pragma_table_info('people')", String.class)).doesNotContain("nickname");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM sqlite_master WHERE name = 'notes'", Integer.class)).isZero();

        JsonNode failure = new ObjectMapper().readTree(StartupFailure.file(dataPath).toFile());
        assertThat(failure.get("phase").asText()).isEqualTo("migration");
        assertThat(failure.get("fromVersion").asText()).isEqualTo("1");
        assertThat(failure.get("targetVersion").asText()).isEqualTo("2");
        assertThat(failure.get("error").asText()).contains("missing_table");
        Path backup = Path.of(failure.get("backup").asText());
        assertThat(backup).exists().startsWith(dataPath.resolve("backups"));
        assertThat(new JdbcTemplate(new DriverManagerDataSource("jdbc:sqlite:" + backup)).queryForList("SELECT name FROM people ORDER BY id", String.class))
                .containsExactly("Anna", "Bruno");
    }

    @Test
    void failedBackupIsReportedWithoutBackup(@TempDir Path dataPath) throws Exception {
        var dataSource = new DriverManagerDataSource("jdbc:sqlite:" + dataPath.resolve("associago.db"));
        Path migrations = migrations(dataPath, "");
        flyway(dataSource, migrations, "1").migrate();
        Path blocked = Files.createDirectories(dataPath.resolve("blocked"));
        Files.writeString(blocked.resolve("backups"), "not a directory");

        assertThatThrownBy(() -> FlywayConfig.upgrade(flyway(dataSource, migrations, null), new BackupService(dataSource, blocked.toString()), dataPath))
                .hasMessageContaining("no data was changed");

        JsonNode failure = new ObjectMapper().readTree(StartupFailure.file(dataPath).toFile());
        assertThat(failure.get("phase").asText()).isEqualTo("backup");
        assertThat(failure.get("backup").isNull()).isTrue();
    }

    @Test
    void successfulUpgradeRemovesAnOldReport(@TempDir Path dataPath) throws Exception {
        var dataSource = new DriverManagerDataSource("jdbc:sqlite:" + dataPath.resolve("associago.db"));
        Path migrations = migrations(dataPath, "");
        Files.createDirectories(StartupFailure.file(dataPath).getParent());
        Files.writeString(StartupFailure.file(dataPath), "{\"phase\":\"migration\"}");

        FlywayConfig.upgrade(flyway(dataSource, migrations, null), new BackupService(dataSource, dataPath.toString()), dataPath);

        assertThat(StartupFailure.file(dataPath)).doesNotExist();
    }
}
