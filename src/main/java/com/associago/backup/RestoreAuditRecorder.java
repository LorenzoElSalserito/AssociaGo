package com.associago.backup;

import com.associago.compliance.AuditService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;

/**
 * Writes the audit entry of a database restore (B-10, TRD-SYN-003). The desktop app swaps the
 * file with the backend stopped and leaves {@value #MARKER} behind; the first start on the
 * restored database records it in the audit log and removes the marker.
 */
@Component
public class RestoreAuditRecorder {

    static final String MARKER = "config/restore-done.json";
    private static final Logger LOGGER = LoggerFactory.getLogger(RestoreAuditRecorder.class);
    private final AuditService auditService;
    private final Path marker;

    public RestoreAuditRecorder(AuditService auditService, @Value("${associago.data.path}") String dataPath) {
        this.auditService = auditService;
        this.marker = Path.of(dataPath).resolve(MARKER);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onReady() {
        record();
    }

    /** Records a pending restore, if any; returns whether one was recorded. */
    public boolean record() {
        if (!Files.isRegularFile(marker)) {
            return false;
        }
        try {
            Map<?, ?> details = new ObjectMapper().readValue(marker.toFile(), Map.class);
            auditService.log(null, null, "RESTORE", "Database", null,
                    "Database restored from " + details.get("source") + " at " + details.get("restoredAt")
                            + "; previous data kept in " + details.get("backup"));
            Files.delete(marker);
            return true;
        } catch (IOException | RuntimeException e) {
            LOGGER.warn("Restore marker {} not recorded: {}", marker, e.getMessage());
            return false;
        }
    }
}
