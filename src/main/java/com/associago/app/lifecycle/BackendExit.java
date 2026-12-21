package com.associago.app.lifecycle;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Component;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Ordered stop of the desktop backend (TRD-ARC-052, TRD-ARC-053): closes the Spring
 * context, which waits for in-flight requests ({@code server.shutdown: graceful}) and
 * closes the database pool, then ends the JVM. Runs once, on its own thread, so the
 * caller (an HTTP request or the parent watchdog) is never blocked by it.
 */
@Component
public class BackendExit {

    private static final Logger log = LoggerFactory.getLogger(BackendExit.class);

    /** Seam for tests: the real JVM exit would end the test run. */
    interface Terminator {
        void exit(int status);
    }

    private final ConfigurableApplicationContext context;
    private final AtomicBoolean requested = new AtomicBoolean(false);
    private volatile Terminator terminator = System::exit;

    public BackendExit(ConfigurableApplicationContext context) {
        this.context = context;
    }

    void setTerminator(Terminator terminator) {
        this.terminator = terminator;
    }

    public boolean isRequested() {
        return requested.get();
    }

    /**
     * Starts the ordered stop. Returns {@code false} when a stop is already in progress.
     */
    public boolean request(String reason, long delayMillis) {
        if (!requested.compareAndSet(false, true)) {
            return false;
        }
        log.info("Backend stop requested: {}", reason);
        Thread stopper = new Thread(() -> {
            try {
                if (delayMillis > 0) {
                    Thread.sleep(delayMillis);
                }
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            int status = SpringApplication.exit(context, () -> 0);
            terminator.exit(status);
        }, "associago-backend-exit");
        stopper.setDaemon(false);
        stopper.start();
        return true;
    }
}
