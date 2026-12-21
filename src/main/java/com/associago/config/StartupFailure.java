package com.associago.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Tells the desktop app why the backend could not start: {@code config/startup-failure.json}
 * in the data folder, read by the recovery window. It holds the phase (backup or migration),
 * the schema versions, the backup taken before the upgrade and the error, never user data.
 */
public final class StartupFailure {

    public static final String FILE = "startup-failure.json";
    private static final int MAX_ERROR = 600;
    private static final Logger log = LoggerFactory.getLogger(StartupFailure.class);
    private static final ObjectMapper JSON = new ObjectMapper();

    private StartupFailure() { }

    static Path file(Path dataPath) {
        return dataPath.resolve("config").resolve(FILE);
    }

    static void write(Path dataPath, String phase, String fromVersion, String targetVersion, String backup, Throwable error) {
        Map<String, Object> failure = new LinkedHashMap<>();
        failure.put("schemaVersion", 1);
        failure.put("phase", phase);
        failure.put("fromVersion", fromVersion);
        failure.put("targetVersion", targetVersion);
        failure.put("backup", backup);
        failure.put("error", describe(error));
        failure.put("at", Instant.now().toString());
        Path target = file(dataPath);
        try {
            Files.createDirectories(target.getParent());
            Path tmp = target.resolveSibling(FILE + ".tmp");
            JSON.writerWithDefaultPrettyPrinter().writeValue(tmp.toFile(), failure);
            Files.move(tmp, target, java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException e) {
            log.error("Could not write {}", target, e);
        }
    }

    static void clear(Path dataPath) {
        try {
            Files.deleteIfExists(file(dataPath));
        } catch (IOException e) {
            log.warn("Could not remove {}", file(dataPath), e);
        }
    }

    /** The error chain in one line: the schema change that failed and why, cut to a readable length. */
    private static String describe(Throwable error) {
        StringBuilder text = new StringBuilder();
        for (Throwable t = error; t != null && text.length() < MAX_ERROR; t = t.getCause() == t ? null : t.getCause()) {
            if (!text.isEmpty()) { text.append(" <- "); }
            text.append(t.getClass().getSimpleName()).append(": ").append(String.valueOf(t.getMessage()).replaceAll("\\s+", " ").trim());
        }
        return text.length() > MAX_ERROR ? text.substring(0, MAX_ERROR) + "…" : text.toString();
    }
}
