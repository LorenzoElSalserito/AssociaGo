package com.associago.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Remembers the first backup of an upgrade until the upgrade succeeds: {@code config/upgrade-in-progress.json}.
 * Each start of a failing upgrade takes a new backup and prunes the old ones; without this marker a few
 * retries would prune the one copy that still holds the data exactly as they were before the upgrade.
 */
final class UpgradeInProgress {

    static final String FILE = "upgrade-in-progress.json";
    private static final Logger log = LoggerFactory.getLogger(UpgradeInProgress.class);
    private static final ObjectMapper JSON = new ObjectMapper();

    private UpgradeInProgress() { }

    static Path file(Path dataPath) {
        return dataPath.resolve("config").resolve(FILE);
    }

    /** The first backup of the unfinished upgrade, or null when there is none or its file is gone. */
    static Path firstBackup(Path dataPath) {
        Path marker = file(dataPath);
        if (!Files.isRegularFile(marker)) {
            return null;
        }
        try {
            JsonNode node = JSON.readTree(marker.toFile()).get("backup");
            if (node == null || !node.isTextual()) {
                return null;
            }
            Path backup = Path.of(node.asText());
            return Files.isRegularFile(backup) ? backup : null;
        } catch (IOException | RuntimeException e) {
            log.warn("Ignoring unreadable {}", marker, e);
            return null;
        }
    }

    static void write(Path dataPath, String backup, String fromVersion, String targetVersion) {
        Map<String, Object> marker = new LinkedHashMap<>();
        marker.put("schemaVersion", 1);
        marker.put("backup", backup);
        marker.put("fromVersion", fromVersion);
        marker.put("targetVersion", targetVersion);
        marker.put("at", Instant.now().toString());
        Path target = file(dataPath);
        try {
            Files.createDirectories(target.getParent());
            Path tmp = target.resolveSibling(FILE + ".tmp");
            JSON.writerWithDefaultPrettyPrinter().writeValue(tmp.toFile(), marker);
            Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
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
}
