package com.associago.config;

import com.associago.backup.BackupService;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** An existing database is backed up before Flyway changes it; a failed backup stops the upgrade. */
class FlywayUpgradeBackupTests {

    private static Flyway flyway(DriverManagerDataSource dataSource, String target) {
        var configuration = Flyway.configure().dataSource(dataSource).locations("classpath:db/migration").baselineOnMigrate(true);
        if (target != null) {
            configuration.target(target);
        }
        return configuration.load();
    }

    private static DriverManagerDataSource sqlite(Path file) {
        return new DriverManagerDataSource("jdbc:sqlite:" + file.toAbsolutePath());
    }

    private static List<Path> backups(Path dataPath) throws IOException {
        Path dir = dataPath.resolve("backups");
        if (!Files.isDirectory(dir)) {
            return List.of();
        }
        try (var files = Files.list(dir)) {
            return files.filter(p -> p.getFileName().toString().startsWith(FlywayConfig.PRE_MIGRATION_PREFIX)).toList();
        }
    }

    private static String schemaVersion(DriverManagerDataSource dataSource) {
        return new JdbcTemplate(dataSource).queryForObject(
                "SELECT version FROM flyway_schema_history WHERE success = 1 ORDER BY installed_rank DESC LIMIT 1", String.class);
    }

    @Test
    void freshDatabaseIsMigratedWithoutBackup(@TempDir Path dataPath) throws IOException {
        var dataSource = sqlite(dataPath.resolve("fresh.db"));
        Flyway flyway = flyway(dataSource, null);

        FlywayConfig.backupBeforeUpgrade(flyway, new BackupService(dataSource, dataPath.toString()));
        flyway.migrate();

        assertThat(backups(dataPath)).isEmpty();
    }

    @Test
    void existingDatabaseIsBackedUpBeforeTheUpgrade(@TempDir Path dataPath) throws IOException {
        var dataSource = sqlite(dataPath.resolve("associago.db"));
        flyway(dataSource, "40").migrate();
        new JdbcTemplate(dataSource).update("INSERT INTO associations(id, name) VALUES (1, 'Prima dell''aggiornamento')");

        Flyway flyway = flyway(dataSource, null);
        FlywayConfig.backupBeforeUpgrade(flyway, new BackupService(dataSource, dataPath.toString()));
        flyway.migrate();

        List<Path> taken = backups(dataPath);
        assertThat(taken).hasSize(1);
        assertThat(taken.get(0).getFileName().toString()).startsWith("pre-migration_v40_");
        var backup = sqlite(taken.get(0));
        assertThat(schemaVersion(backup)).isEqualTo("40");
        assertThat(new JdbcTemplate(backup).queryForObject("SELECT name FROM associations WHERE id = 1", String.class))
                .isEqualTo("Prima dell'aggiornamento");
        assertThat(Integer.parseInt(schemaVersion(dataSource))).isGreaterThan(40);
    }

    @Test
    void upToDateDatabaseIsNotBackedUpAgain(@TempDir Path dataPath) throws IOException {
        var dataSource = sqlite(dataPath.resolve("associago.db"));
        flyway(dataSource, null).migrate();

        FlywayConfig.backupBeforeUpgrade(flyway(dataSource, null), new BackupService(dataSource, dataPath.toString()));

        assertThat(backups(dataPath)).isEmpty();
    }

    @Test
    void failedBackupStopsTheUpgradeAndLeavesTheSchemaUntouched(@TempDir Path dataPath) throws IOException {
        var dataSource = sqlite(dataPath.resolve("associago.db"));
        flyway(dataSource, "40").migrate();
        // A regular file where the backup folder should be: the backup cannot be written.
        Path blockedDataPath = dataPath.resolve("blocked");
        Files.createDirectories(blockedDataPath);
        Files.writeString(blockedDataPath.resolve("backups"), "not a directory");

        Flyway flyway = flyway(dataSource, null);
        assertThatThrownBy(() -> FlywayConfig.backupBeforeUpgrade(flyway, new BackupService(dataSource, blockedDataPath.toString())))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("no data was changed");
        assertThat(schemaVersion(dataSource)).isEqualTo("40");
    }

    @Test
    void onlyTheNewestPreMigrationBackupsAreKept(@TempDir Path dataPath) throws IOException {
        Path dir = Files.createDirectories(dataPath.resolve("backups"));
        for (int i = 1; i <= 7; i++) {
            Files.writeString(dir.resolve(FlywayConfig.PRE_MIGRATION_PREFIX + "v40_2026010" + i + ".db"), "x");
        }
        Files.writeString(dir.resolve("associago_backup_20260101.db"), "manual");

        new BackupService(sqlite(dataPath.resolve("unused.db")), dataPath.toString())
                .pruneBackups(FlywayConfig.PRE_MIGRATION_PREFIX, FlywayConfig.PRE_MIGRATION_BACKUPS_KEPT);

        assertThat(backups(dataPath)).hasSize(5)
                .noneMatch(p -> p.getFileName().toString().contains("20260101") || p.getFileName().toString().contains("20260102"));
        assertThat(dir.resolve("associago_backup_20260101.db")).exists();
    }
}
