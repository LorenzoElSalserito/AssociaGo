package com.associago.config;

import com.associago.backup.BackupService;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.io.IOException;
import java.nio.file.Path;

@Configuration
public class FlywayConfig {

    /** File name prefix of the automatic backups taken before a schema upgrade. */
    public static final String PRE_MIGRATION_PREFIX = "pre-migration_";
    /** How many automatic pre-migration backups are kept. */
    static final int PRE_MIGRATION_BACKUPS_KEPT = 5;

    private static final Logger log = LoggerFactory.getLogger(FlywayConfig.class);

    private final AppConfigManager configManager;

    public FlywayConfig(AppConfigManager configManager) {
        this.configManager = configManager;
    }

    @Bean
    public Flyway flyway(DataSource dataSource, BackupService backupService, @Value("${associago.data.path}") String dataPath) {
        // Always run migrations to ensure schema consistency,
        // whether in setup mode (setup.db) or configured mode.
        var config = configManager.loadConfig();
        boolean remote = config.isConfigured() && "MARIADB".equalsIgnoreCase(config.getDbType());
        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations(remote ? "classpath:db/mariadb" : "classpath:db/migration")
                .baselineOnMigrate(!remote)
                .load();
        upgrade(flyway, backupService, Path.of(dataPath));
        return flyway;
    }

    /**
     * Backup, then migrations. If either fails, the reason is left in {@code config/startup-failure.json}
     * for the recovery window of the desktop app and the start stops. On SQLite each migration runs in
     * its own transaction: the one that fails leaves no trace, and the backup holds the data as they
     * were before the upgrade began.
     */
    static void upgrade(Flyway flyway, BackupService backupService, Path dataPath) {
        var info = flyway.info();
        String from = info.current() == null || info.current().getVersion() == null ? null : info.current().getVersion().getVersion();
        var pending = info.pending();
        String target = pending.length == 0 || pending[pending.length - 1].getVersion() == null ? from : pending[pending.length - 1].getVersion().getVersion();
        String backup;
        // An earlier start of this same upgrade failed: its first backup must survive the pruning.
        Path firstBackup = UpgradeInProgress.firstBackup(dataPath);
        try {
            backup = backupBeforeUpgrade(flyway, backupService, firstBackup);
        } catch (RuntimeException | Error e) {
            StartupFailure.write(dataPath, "backup", from, target, null, e);
            throw e;
        }
        if (firstBackup == null && backup != null) {
            UpgradeInProgress.write(dataPath, backup, from, target);
        }
        try {
            flyway.migrate();
        } catch (RuntimeException | Error e) {
            // Errors too (out of memory, a broken driver): the recovery window needs the report either way.
            StartupFailure.write(dataPath, "migration", from, target, backup, e);
            throw e;
        }
        StartupFailure.clear(dataPath);
        UpgradeInProgress.clear(dataPath);
    }

    /**
     * An existing database with pending migrations is copied before it is
     * changed. If the copy fails the upgrade does not start: the application
     * refuses to run rather than migrate data it could not save. Returns the backup, or null when none was needed.
     */
    static String backupBeforeUpgrade(Flyway flyway, BackupService backupService) {
        return backupBeforeUpgrade(flyway, backupService, null);
    }

    /** As above; {@code keep}, when set, is never pruned (the first backup of an unfinished upgrade). */
    static String backupBeforeUpgrade(Flyway flyway, BackupService backupService, Path keep) {
        var info = flyway.info();
        MigrationInfo current = info.current();
        int pending = info.pending().length;
        if (current == null || pending == 0) { // fresh database or already up to date
            return null;
        }
        String from = current.getVersion() == null ? "baseline" : current.getVersion().getVersion();
        try {
            String path = backupService.createBackup(PRE_MIGRATION_PREFIX + "v" + from + "_");
            log.info("Backup before upgrading schema v{} ({} pending migrations): {}", from, pending, path);
            backupService.pruneBackups(PRE_MIGRATION_PREFIX, PRE_MIGRATION_BACKUPS_KEPT, keep);
            return path;
        } catch (IOException | RuntimeException e) {
            throw new IllegalStateException(
                    "Backup before the database upgrade failed: the upgrade was not started and no data was changed.", e);
        }
    }
}
