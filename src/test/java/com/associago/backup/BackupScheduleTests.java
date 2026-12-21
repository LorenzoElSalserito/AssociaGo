package com.associago.backup;

import com.associago.backup.BackupScheduleService.Frequency;
import com.associago.backup.BackupScheduleService.Schedule;
import com.associago.shared.i18n.LocalizedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** TRD-SYN-002: automatic copies at the chosen frequency, only the newest kept, manual copies untouched. */
class BackupScheduleTests {

    @TempDir Path data;

    private DriverManagerDataSource sqlite() throws Exception {
        var source = new DriverManagerDataSource("jdbc:sqlite:" + data.resolve("live.db"));
        try (var connection = source.getConnection(); var statement = connection.createStatement()) {
            statement.execute("CREATE TABLE IF NOT EXISTS records (id INTEGER PRIMARY KEY)");
        }
        return source;
    }

    private BackupScheduleService at(DriverManagerDataSource source, Duration ahead) {
        Clock clock = Clock.fixed(Instant.now().plus(ahead), ZoneOffset.UTC);
        return new BackupScheduleService(new BackupService(source, data.toString()), source, data.toString(), clock);
    }

    @Test
    void aLocalDatabaseIsCopiedDailyUntilTheChoiceIsChanged() throws Exception {
        var source = sqlite();
        var today = at(source, Duration.ZERO);
        assertThat(today.schedule()).isEqualTo(new Schedule(Frequency.DAILY, 7));
        assertThat(today.status().copies()).isZero();

        today.runIfDue();
        today.runIfDue();
        var status = today.status();
        assertThat(status.copies()).as("one copy a day, not one per check").isEqualTo(1);
        assertThat(status.lastBackupAt()).isNotNull();
        assertThat(status.nextDueAt()).isEqualTo(status.lastBackupAt().plusDays(1));
        assertThat(status.lastError()).isNull();

        at(source, Duration.ofHours(25)).runIfDue();
        assertThat(today.status().copies()).isEqualTo(2);
    }

    @Test
    void onlyTheNewestAutomaticCopiesAreKept() throws Exception {
        var source = sqlite();
        var service = at(source, Duration.ZERO);
        String manual = new BackupService(source, data.toString()).createBackup();
        service.save(new Schedule(Frequency.WEEKLY, 2));
        for (int i = 0; i < 3; i++) {
            assertThat(service.run(2)).isPresent();
        }
        assertThat(service.status().copies()).isEqualTo(2);
        assertThat(Path.of(manual)).as("manual backups are never pruned").exists();

        service.save(new Schedule(Frequency.WEEKLY, 1));
        assertThat(service.status().copies()).as("a lower limit applies at once").isEqualTo(1);
        assertThat(at(source, Duration.ZERO).schedule()).isEqualTo(new Schedule(Frequency.WEEKLY, 1));
    }

    @Test
    void switchedOffNothingIsCopied() throws Exception {
        var service = at(sqlite(), Duration.ofDays(30));
        service.save(new Schedule(Frequency.OFF, 7));
        service.runIfDue();
        assertThat(service.status().copies()).isZero();
        assertThat(service.status().nextDueAt()).isNull();
    }

    @Test
    void anImpossibleChoiceIsRefusedAndAnUnreadableFileFallsBackToDefaults() throws Exception {
        var service = at(sqlite(), Duration.ZERO);
        for (Schedule wrong : new Schedule[] {new Schedule(Frequency.DAILY, 0), new Schedule(Frequency.DAILY, 61), new Schedule(null, 7)}) {
            assertThatThrownBy(() -> service.save(wrong)).isInstanceOf(LocalizedException.class)
                    .hasMessage("error.backup.invalidSchedule");
        }
        Files.writeString(data.resolve("backup-schedule.json"), "{not json");
        assertThat(service.schedule()).isEqualTo(new Schedule(Frequency.DAILY, 7));
    }

    @Test
    void aFailedCopyIsReportedNotThrown() throws Exception {
        var source = new DriverManagerDataSource("jdbc:h2:mem:schedule-test");
        var service = new BackupScheduleService(new BackupService(source, data.toString()), source, data.toString(), Clock.systemUTC());
        service.runIfDue();
        assertThat(service.status().lastError()).contains("only for SQLite");
        assertThat(service.status().copies()).isZero();
    }
}
