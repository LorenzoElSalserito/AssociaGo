package com.associago.app.lifecycle;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * TRD-ARC-053: the desktop app passes its own PID ({@code -Dassociago.parent-pid}); when
 * that process disappears, even after a crash of the Electron main process, the backend
 * stops in order instead of staying behind as an orphan holding the database file.
 * Without the property (server profile, tests, manual runs) the watchdog does nothing.
 */
@Component
public class ParentProcessWatchdog {

    private static final Logger log = LoggerFactory.getLogger(ParentProcessWatchdog.class);

    private final BackendExit backendExit;
    private final long parentPid;

    public ParentProcessWatchdog(BackendExit backendExit,
                                 @Value("${associago.parent-pid:0}") long parentPid) {
        this.backendExit = backendExit;
        this.parentPid = parentPid;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void watch() {
        watch(parentPid > 0 ? ProcessHandle.of(parentPid) : Optional.empty(), parentPid);
    }

    /** Package-private for tests: watches the given handle, or stops if it is already gone. */
    void watch(Optional<ProcessHandle> parent, long pid) {
        if (pid <= 0) {
            return;
        }
        if (parent.isEmpty() || !parent.get().isAlive()) {
            backendExit.request("parent process " + pid + " not running", 0);
            return;
        }
        log.info("Watching parent process {}: the backend stops when it exits", pid);
        parent.get().onExit().thenRun(() -> backendExit.request("parent process " + pid + " exited", 0));
    }
}
