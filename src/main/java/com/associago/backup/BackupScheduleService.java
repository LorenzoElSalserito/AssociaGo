package com.associago.backup;

import com.associago.shared.i18n.LocalizedException;
import com.associago.storage.RemoteStorageService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Automatic backups (TRD-SYN-002): a copy of the database at the chosen frequency, in the same folder as
 * the manual ones, keeping only the newest copies. The choice belongs to this installation, not to an
 * association, so it lives in a file of the data folder. Manual and pre-upgrade backups are never touched.
 */
@Service
public class BackupScheduleService {

    static final String PREFIX = "associago_auto_";
    static final int MAX_COPIES = 60;
    private static final String FILE = "backup-schedule.json";
    private static final Logger log = LoggerFactory.getLogger(BackupScheduleService.class);

    /** How often a copy is made. */
    public enum Frequency {
        OFF(null), DAILY(Duration.ofDays(1)), WEEKLY(Duration.ofDays(7));

        private final Duration interval;

        Frequency(Duration interval) {
            this.interval = interval;
        }
    }

    /** The chosen frequency and how many automatic copies to keep. */
    public record Schedule(Frequency frequency, int keep) {
    }

    /** The schedule, with when the last copy was made (UTC), when the next is due and the last failure. */
    public record Status(Frequency frequency, int keep, LocalDateTime lastBackupAt, LocalDateTime nextDueAt,
                         int copies, String folder, String lastError) {
    }

    private final BackupService backups;
    private final DataSource dataSource;
    private final Path settingsFile;
    private final Path folder;
    private final ObjectMapper json = new ObjectMapper();
    private final Clock clock;
    private volatile String lastError;
    private RemoteStorageService remoteStorage;

    @Autowired
    public BackupScheduleService(BackupService backups, DataSource dataSource, @Value("${associago.data.path}") String dataPath) {
        this(backups, dataSource, dataPath, Clock.systemUTC());
    }

    BackupScheduleService(BackupService backups, DataSource dataSource, String dataPath, Clock clock) {
        this.backups = backups;
        this.dataSource = dataSource;
        this.settingsFile = Path.of(dataPath).resolve(FILE);
        this.folder = Path.of(dataPath).resolve("backups");
        this.clock = clock;
    }

    /** The copy on the user's WebDAV server, when one is configured (absent in unit tests). */
    @Autowired(required = false)
    void setRemoteStorage(RemoteStorageService remoteStorage) {
        this.remoteStorage = remoteStorage;
    }

    /**
     * The saved schedule. Until one is saved: a daily copy, seven kept, for the local database; none for a
     * shared MariaDB server, whose backups belong to the server and whose full copy would otherwise land
     * on every computer that uses it.
     */
    public Schedule schedule() {
        if (Files.isRegularFile(settingsFile)) {
            try {
                return valid(json.readValue(settingsFile.toFile(), Schedule.class));
            } catch (IOException | LocalizedException e) {
                log.warn("Automatic backup settings unreadable, defaults used: {}", e.getMessage());
            }
        }
        return new Schedule(sharedServer() ? Frequency.OFF : Frequency.DAILY, 7);
    }

    public Status save(Schedule schedule) throws IOException {
        Schedule checked = valid(schedule);
        Files.createDirectories(settingsFile.getParent());
        json.writeValue(settingsFile.toFile(), checked);
        backups.pruneBackups(PREFIX, checked.keep());
        return status();
    }

    public Status status() throws IOException {
        Schedule schedule = schedule();
        List<Path> copies = copies();
        LocalDateTime last = copies.isEmpty() ? null : modifiedUtc(copies.get(0));
        LocalDateTime next = schedule.frequency().interval == null ? null
                : last == null ? now() : last.plus(schedule.frequency().interval);
        return new Status(schedule.frequency(), schedule.keep(), last, next, copies.size(),
                folder.toAbsolutePath().toString(), lastError);
    }

    /** Checked every hour, first a few minutes after start so start-up stays quick. */
    @Scheduled(initialDelayString = "${associago.backup.initial-delay:PT10M}", fixedDelayString = "${associago.backup.check-interval:PT1H}")
    public void runIfDue() {
        try {
            Status status = status();
            if (status.nextDueAt() != null && !status.nextDueAt().isAfter(now())) {
                run(status.keep());
            }
        } catch (IOException e) {
            lastError = e.getMessage();
            log.warn("Automatic backup check failed: {}", e.getMessage());
        }
    }

    synchronized Optional<String> run(int keep) {
        try {
            String path = backups.createBackup(PREFIX);
            backups.pruneBackups(PREFIX, keep);
            if (remoteStorage != null) {
                remoteStorage.copyBackup(Path.of(path), keep);
            }
            lastError = null;
            log.info("Automatic backup written: {}", path);
            return Optional.of(path);
        } catch (IOException e) {
            lastError = e.getMessage();
            log.warn("Automatic backup failed: {}", e.getMessage());
            return Optional.empty();
        }
    }

    private static Schedule valid(Schedule schedule) {
        if (schedule == null || schedule.frequency() == null || schedule.keep() < 1 || schedule.keep() > MAX_COPIES) {
            throw new LocalizedException("error.backup.invalidSchedule", MAX_COPIES);
        }
        return schedule;
    }

    private List<Path> copies() throws IOException {
        if (!Files.isDirectory(folder)) {
            return List.of();
        }
        try (var files = Files.list(folder)) {
            return files.filter(path -> path.getFileName().toString().startsWith(PREFIX))
                    .sorted(Comparator.comparing((Path path) -> path.getFileName().toString()).reversed())
                    .toList();
        }
    }

    private boolean sharedServer() {
        try (var connection = dataSource.getConnection()) {
            return connection.getMetaData().getURL().startsWith("jdbc:mariadb:");
        } catch (java.sql.SQLException e) {
            return false;
        }
    }

    private LocalDateTime now() {
        return LocalDateTime.now(clock).withNano(0);
    }

    private static LocalDateTime modifiedUtc(Path file) throws IOException {
        Instant modified = Files.getLastModifiedTime(file).toInstant();
        return LocalDateTime.ofInstant(modified, ZoneOffset.UTC).withNano(0);
    }
}
