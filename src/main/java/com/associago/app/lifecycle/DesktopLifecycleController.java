package com.associago.app.lifecycle;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * TRD-ARC-052: local stop endpoint for the desktop app, so the backend closes in order
 * on every OS (on Windows a process kill is a TerminateProcess with no shutdown hooks).
 * Only in the desktop profile (authentication off), where every {@code /api/**} call
 * already needs the per-launch token (ADR-014). The reply leaves before the stop starts.
 */
@RestController
@RequestMapping("/api/v1/system")
@ConditionalOnProperty(prefix = "associago.auth", name = "enabled", havingValue = "false", matchIfMissing = true)
public class DesktopLifecycleController {

    static final long REPLY_GRACE_MILLIS = 200;

    private final BackendExit backendExit;

    public DesktopLifecycleController(BackendExit backendExit) {
        this.backendExit = backendExit;
    }

    @PostMapping("/shutdown")
    public ResponseEntity<Map<String, Object>> shutdown() {
        boolean started = backendExit.request("requested by the desktop app", REPLY_GRACE_MILLIS);
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(Map.of("stopping", true, "alreadyInProgress", !started));
    }
}
