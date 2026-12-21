package com.associago.backup;

import com.associago.storage.RemoteStorageService;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/backup")
public class BackupController {

    private final BackupService backupService;
    private final DatabaseRestoreService restoreService;
    private final BackupScheduleService schedule;
    private final RemoteStorageService remoteStorage;

    public BackupController(BackupService backupService, DatabaseRestoreService restoreService, BackupScheduleService schedule,
                            RemoteStorageService remoteStorage) {
        this.backupService = backupService;
        this.restoreService = restoreService;
        this.schedule = schedule;
        this.remoteStorage = remoteStorage;
    }

    /** Automatic backups of this installation: frequency, copies kept, last and next copy (TRD-SYN-002). */
    @GetMapping("/schedule")
    public BackupScheduleService.Status schedule() throws IOException {
        return schedule.status();
    }

    @PutMapping("/schedule")
    public BackupScheduleService.Status saveSchedule(@RequestBody BackupScheduleService.Schedule request) throws IOException {
        return schedule.save(request);
    }

    @PostMapping("/create")
    public ResponseEntity<Map<String, String>> createBackup() {
        try {
            String path = backupService.createBackup();
            remoteStorage.copyBackup(Path.of(path), null);
            return ResponseEntity.ok(Collections.singletonMap("path", path));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Collections.singletonMap("message", e.getMessage()));
        }
    }

    /** Portable export: a consistent snapshot, never the live file (TRD-SYN-004). */
    @GetMapping("/export")
    public ResponseEntity<StreamingResponseBody> export() throws IOException {
        Path snapshot = restoreService.exportSnapshot();
        String extension = snapshot.getFileName().toString().endsWith(".json") ? "json" : "db";
        String name = "associago-" + LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMdd-HHmm")) + "." + extension;
        StreamingResponseBody body = out -> {
            try {
                Files.copy(snapshot, out);
            } finally {
                Files.deleteIfExists(snapshot);
            }
        };
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(name).build().toString())
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(Files.size(snapshot))
                .body(body);
    }

    /** Checks a candidate already copied into the data folder by the desktop app (TRD-DAT-041). */
    @PostMapping("/restore/check")
    public DatabaseRestoreService.RestoreCheck checkRestore(@RequestBody Map<String, String> request) {
        return restoreService.check(request.get("path"));
    }

    /** Backup of the current data taken right before the desktop app swaps the file. */
    @PostMapping("/restore/prepare")
    public Map<String, String> prepareRestore() throws IOException {
        return Map.of("backup", restoreService.preRestoreBackup().toString(),
                "database", restoreService.activeDatabaseFile().toString());
    }
}
