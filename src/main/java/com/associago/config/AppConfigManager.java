package com.associago.config;

import com.associago.shared.secret.SecretCipher;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@Component
public class AppConfigManager {
    private static final Logger logger = LoggerFactory.getLogger(AppConfigManager.class);
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${associago.data.path}")
    private String dataPath;

    private static SecretCipher cipher(String path) {
        return SecretCipher.forDataPath(Path.of(path));
    }

    private String getConfigFilePath() {
        return dataPath + "/config.json";
    }

    public AppConfig loadConfig() {
        // If dataPath is not injected yet (e.g. during early startup), fallback to system property
        String path = dataPath;
        if (path == null) {
            path = System.getProperty("associago.data.path", System.getProperty("user.home") + "/.associago");
        }
        
        File file = new File(path + "/config.json");
        if (!file.exists()) {
            return new AppConfig(); // Not configured
        }
        try {
            AppConfig config = objectMapper.readValue(file, AppConfig.class);
            String stored = config.getDbPassword();
            // The password is encrypted at rest (ADR-017); in memory it is plain for the JDBC driver.
            config.setDbPassword(cipher(path).decryptOrNull(stored, "config.json dbPassword"));
            if (stored != null && !stored.isEmpty() && !SecretCipher.isEncrypted(stored) && dataPath != null) {
                saveConfig(config); // plain text written by an older version: encrypt it now
                logger.info("config.json: database password encrypted at rest");
            }
            return config;
        } catch (IOException e) {
            logger.error("Failed to load config", e);
            return new AppConfig();
        }
    }

    public void saveConfig(AppConfig config) throws IOException {
        Path path = Paths.get(dataPath);
        if (!Files.exists(path)) {
            Files.createDirectories(path);
        }
        config.setConfigured(true);
        Path target = Path.of(getConfigFilePath());
        Path temporary = Files.createTempFile(path, "config-", ".json");
        try {
            try { Files.setPosixFilePermissions(temporary, java.nio.file.attribute.PosixFilePermissions.fromString("rw-------")); }
            catch (UnsupportedOperationException ignored) { /* Windows uses inherited ACLs. */ }
            String plain = config.getDbPassword();
            try {
                config.setDbPassword(cipher(dataPath).encrypt(plain));
                objectMapper.writeValue(temporary.toFile(), config);
            } finally {
                config.setDbPassword(plain);
            }
            try { Files.move(temporary, target, java.nio.file.StandardCopyOption.ATOMIC_MOVE, java.nio.file.StandardCopyOption.REPLACE_EXISTING); }
            catch (java.nio.file.AtomicMoveNotSupportedException e) { Files.move(temporary, target, java.nio.file.StandardCopyOption.REPLACE_EXISTING); }
        } finally { Files.deleteIfExists(temporary); }
    }
}
