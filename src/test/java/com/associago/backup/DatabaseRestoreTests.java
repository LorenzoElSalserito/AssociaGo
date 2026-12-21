package com.associago.backup;

import com.associago.compliance.AuditService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.Arrays;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;

/** B-10: consistent export and a restore that checks the file before anything is replaced. */
@SpringBootTest
@AutoConfigureMockMvc
class DatabaseRestoreTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired private MockMvc mockMvc;
    @Autowired private BackupService backupService;
    @Autowired private DatabaseRestoreService restoreService;
    @Autowired private RestoreAuditRecorder recorder;
    @Autowired private AuditService auditService;
    @Autowired private JdbcTemplate jdbc;
    @Value("${associago.data.path}") private String dataPath;

    private Path candidate() throws Exception {
        Path copy = Path.of(dataPath).resolve("restore-test-" + UUID.randomUUID() + ".db");
        Files.copy(Path.of(backupService.createBackup("test_")), copy);
        return copy;
    }

    private String check(Path file) throws Exception {
        return new ObjectMapper().writeValueAsString(Map.of("path", file.toString()));
    }

    @Test
    void exportIsAConsistentSqliteSnapshotAndLeavesNoFileBehind() throws Exception {
        MvcResult started = mockMvc.perform(get("/api/v1/backup/export"))
                .andExpect(request().asyncStarted()).andReturn();
        MvcResult done = mockMvc.perform(asyncDispatch(started)).andExpect(status().isOk()).andReturn();
        assertThat(done.getResponse().getHeader("Content-Disposition")).contains("associago-").contains(".db");
        byte[] body = done.getResponse().getContentAsByteArray();
        assertThat(Arrays.copyOf(body, 16)).isEqualTo("SQLite format 3\0".getBytes(StandardCharsets.US_ASCII));
        try (var files = Files.list(Path.of(dataPath).resolve("backups"))) {
            assertThat(files.map(f -> f.getFileName().toString())).noneMatch(name -> name.startsWith("export_"));
        }
    }

    @Test
    void aGoodBackupPassesTheCheck() throws Exception {
        Path file = candidate();
        mockMvc.perform(post("/api/v1/backup/restore/check").contentType(MediaType.APPLICATION_JSON).content(check(file)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.schemaVersion").value(restoreService.check(file.toString()).appSchemaVersion()))
                .andExpect(jsonPath("$.associations").isNumber());
        Files.delete(file);
    }

    @Test
    void outsideTheDataFolderOrNotSqliteIsRefused() throws Exception {
        Path outside = Files.createTempFile("outside-", ".db");
        mockMvc.perform(post("/api/v1/backup/restore/check").contentType(MediaType.APPLICATION_JSON).content(check(outside)))
                .andExpect(status().isBadRequest());
        Path text = Path.of(dataPath).resolve("not-a-db-" + UUID.randomUUID() + ".db");
        Files.writeString(text, "hello");
        mockMvc.perform(post("/api/v1/backup/restore/check").contentType(MediaType.APPLICATION_JSON).content(check(text)))
                .andExpect(status().isBadRequest());
        Files.delete(outside);
        Files.delete(text);
    }

    @Test
    void damagedForeignAndNewerDatabasesAreRefused() throws Exception {
        Path damaged = candidate();
        byte[] bytes = Files.readAllBytes(damaged);
        // Keep the header, wreck the pages.
        for (int i = 4096; i < Math.min(bytes.length, 4096 * 3); i++) {
            bytes[i] = (byte) 0xA5;
        }
        Files.write(damaged, bytes);
        mockMvc.perform(post("/api/v1/backup/restore/check").contentType(MediaType.APPLICATION_JSON).content(check(damaged)))
                .andExpect(status().isBadRequest());

        Path foreign = Path.of(dataPath).resolve("foreign-" + UUID.randomUUID() + ".db");
        try (Connection connection = DriverManager.getConnection("jdbc:sqlite:" + foreign);
             Statement statement = connection.createStatement()) {
            statement.execute("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)");
        }
        mockMvc.perform(post("/api/v1/backup/restore/check").contentType(MediaType.APPLICATION_JSON).content(check(foreign)))
                .andExpect(status().isBadRequest());

        Path newer = candidate();
        try (Connection connection = DriverManager.getConnection("jdbc:sqlite:" + newer);
             Statement statement = connection.createStatement()) {
            statement.execute("INSERT INTO flyway_schema_history (installed_rank, version, description, type, script,"
                    + " installed_by, installed_on, execution_time, success) VALUES (99999, '999', 'future', 'SQL',"
                    + " 'V999__future.sql', 'test', '2030-01-01', 1, 1)");
        }
        mockMvc.perform(post("/api/v1/backup/restore/check").contentType(MediaType.APPLICATION_JSON).content(check(newer)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("999")));
        for (Path file : new Path[] {damaged, foreign, newer}) {
            Files.deleteIfExists(file);
        }
    }

    @Test
    void prepareKeepsACopyOfTheCurrentData() throws Exception {
        String json = mockMvc.perform(post("/api/v1/backup/restore/prepare"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        Path backup = Path.of((String) new ObjectMapper().readValue(json, Map.class).get("backup"));
        assertThat(backup.getFileName().toString()).startsWith(DatabaseRestoreService.PRE_RESTORE_PREFIX);
        assertThat(Files.size(backup)).isPositive();
        Path database = Path.of((String) new ObjectMapper().readValue(json, Map.class).get("database"));
        assertThat(database.getParent()).isEqualTo(Path.of(dataPath).toAbsolutePath().normalize());
        assertThat(Files.exists(database)).isTrue();
    }

    @Test
    void theRestoreIsRecordedInTheAuditLogOnce() throws Exception {
        Path marker = Path.of(dataPath).resolve(RestoreAuditRecorder.MARKER);
        Files.createDirectories(marker.getParent());
        Files.writeString(marker, "{\"source\":\"vecchio.db\",\"restoredAt\":\"2026-12-07T10:00:00Z\",\"backup\":\"pre-restore_x.db\"}");
        long before = jdbc.queryForObject("SELECT count(*) FROM audit_log WHERE action = 'RESTORE'", Long.class);
        assertThat(recorder.record()).isTrue();
        assertThat(Files.exists(marker)).isFalse();
        assertThat(recorder.record()).isFalse();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM audit_log WHERE action = 'RESTORE'", Long.class))
                .isEqualTo(before + 1);
        assertThat(auditService).isNotNull();
    }
}
