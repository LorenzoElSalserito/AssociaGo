package com.associago.config;

import com.associago.security.ApiTokenService;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.web.servlet.context.ServletWebServerApplicationContext;
import org.springframework.context.ApplicationListener;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.lang.management.ManagementFactory;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Component
public class PortWriter implements ApplicationListener<ApplicationReadyEvent> {

    private static final Logger logger = LoggerFactory.getLogger(PortWriter.class);
    private static final String DEFAULT_HOST = "127.0.0.1";
    private static final String PROTOCOL = "http";

    private final ObjectMapper objectMapper;
    private final ApiTokenService apiTokenService;

    @Value("${associago.data.path}")
    private String dataPath;

    @Value("${server.address:127.0.0.1}")
    private String configuredHost;

    public PortWriter(ObjectMapper objectMapper, ApiTokenService apiTokenService) {
        this.objectMapper = objectMapper;
        this.apiTokenService = apiTokenService;
    }

    @Override
    public void onApplicationEvent(ApplicationReadyEvent event) {
        ConfigurableApplicationContext context = event.getApplicationContext();
        if (!(context instanceof ServletWebServerApplicationContext webServerContext)) {
            logger.debug("Skipping connection config write: application context has no web server");
            return;
        }

        int port = webServerContext.getWebServer().getPort();
        logger.info("AssociaGo ready on {}:{}", normalizeHost(configuredHost), port);
        writeConnectionJson(port);
        writeLocalApiJson(port);
    }

    /** Where the AI assistants' server finds this backend (ADR-020 §5): no secret, and gone when the app closes. */
    private void writeLocalApiJson(int port) {
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("schema", 1);
        config.put("port", port);
        config.put("pid", currentPid());
        write(localApiFile(), config);
    }

    @PreDestroy
    void removeLocalApiJson() {
        Path path = localApiFile();
        try {
            // Another instance on the same data folder may have written its own since.
            if (Files.exists(path) && objectMapper.readTree(path.toFile()).path("pid").asLong() == currentPid()) {
                Files.delete(path);
            }
        } catch (IOException e) {
            logger.warn("Could not remove {}: {}", path, e.getMessage());
        }
    }

    private Path localApiFile() {
        return Paths.get(dataPath, "config", "local-api.json");
    }

    private void writeConnectionJson(int port) {
        String host = normalizeHost(configuredHost);
        String baseUrl = PROTOCOL + "://" + host + ":" + port;

        Map<String, Object> config = new LinkedHashMap<>();
        config.put("schemaVersion", 1);
        config.put("protocol", PROTOCOL);
        config.put("host", host);
        config.put("port", port);
        config.put("baseUrl", baseUrl);
        config.put("apiBaseUrl", baseUrl + "/api");
        config.put("healthUrl", baseUrl + "/actuator/health");
        config.put("pid", currentPid());
        config.put("startedAt", Instant.now().toString());
        // Per-launch API token (ADR-014): the file is readable by its owner only.
        config.put("apiToken", apiTokenService.token());
        write(Paths.get(dataPath, "config", "connection.json"), config);
    }

    private void write(Path path, Map<String, Object> config) {
        try {
            if (path.getParent() != null) {
                Files.createDirectories(path.getParent());
                restrictToOwner(path.getParent(), "rwx------");
            }

            Path tmp = path.resolveSibling(path.getFileName() + ".tmp-" + UUID.randomUUID());
            Files.createFile(tmp);
            restrictToOwner(tmp, "rw-------");
            objectMapper.writerWithDefaultPrettyPrinter().writeValue(tmp.toFile(), config);
            moveAtomically(tmp, path);

            logger.info("Connection config written to {}", path);
        } catch (IOException e) {
            logger.error("Failed to write connection config to file: {}", path, e);
        }
    }

    /** POSIX only; on Windows the user profile ACL already limits access. */
    private static void restrictToOwner(Path path, String permissions) throws IOException {
        if (Files.getFileStore(path).supportsFileAttributeView("posix")) {
            Files.setPosixFilePermissions(path, PosixFilePermissions.fromString(permissions));
        }
    }

    private String normalizeHost(String host) {
        if (host == null || host.isBlank() || "localhost".equalsIgnoreCase(host)) {
            return DEFAULT_HOST;
        }

        try {
            InetAddress address = InetAddress.getByName(host);
            if (address.isAnyLocalAddress() || address.isLoopbackAddress()) {
                return address.getHostAddress();
            }
        } catch (UnknownHostException e) {
            logger.warn("Invalid server.address '{}', falling back to {}", host, DEFAULT_HOST);
            return DEFAULT_HOST;
        }

        return host;
    }

    private long currentPid() {
        try {
            return ProcessHandle.current().pid();
        } catch (Throwable ignored) {
            String runtimeName = ManagementFactory.getRuntimeMXBean().getName();
            int at = runtimeName.indexOf('@');
            if (at > 0) {
                try {
                    return Long.parseLong(runtimeName.substring(0, at));
                } catch (NumberFormatException ignoredAgain) {
                    return -1;
                }
            }
            return -1;
        }
    }

    private void moveAtomically(Path tmp, Path target) throws IOException {
        try {
            Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } catch (AtomicMoveNotSupportedException e) {
            Files.move(tmp, target, StandardCopyOption.REPLACE_EXISTING);
        }
    }
}
