package com.associago.shared.secret;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;

/**
 * Secrets at rest (ADR-017, B-07): AES-256-GCM, stored as {@code enc:v1:<base64(iv | ciphertext | tag)>}.
 *
 * <p>The key comes from the system keyring through the desktop app (environment variable
 * {@value #KEY_ENV}); without it the backend uses its own key file {@code config/secret.key},
 * readable by the user only. Values without the prefix are older plain text: they are read
 * as they are and encrypted at the next write or by {@link SecretsAtRestSweep}. Decryption
 * tries every known key, so secrets written with the file key stay readable once the keyring
 * becomes available, and the other way round.
 */
@Component
public class SecretCipher {

    public static final String PREFIX = "enc:v1:";
    public static final String KEY_ENV = "ASSOCIAGO_SECRET_KEY";
    static final String KEY_FILE = "config/secret.key";
    private static final Logger LOGGER = LoggerFactory.getLogger(SecretCipher.class);
    private static final int IV_BYTES = 12;
    private static final int TAG_BITS = 128;
    private static final SecureRandom RANDOM = new SecureRandom();
    private static volatile SecretCipher current;
    private static final java.util.Map<Path, SecretCipher> BY_PATH = new java.util.concurrent.ConcurrentHashMap<>();

    private final Path dataPath;
    private final String environmentKey;
    private volatile List<byte[]> keys;

    @org.springframework.beans.factory.annotation.Autowired
    public SecretCipher(@Value("${associago.data.path}") String dataPath) {
        this(Path.of(dataPath), System.getenv(KEY_ENV));
        current = this;
        BY_PATH.put(this.dataPath.toAbsolutePath().normalize(), this);
    }

    /** The cipher for a data folder: the same keys for every reader of that folder. */
    public static SecretCipher forDataPath(Path dataPath) {
        return BY_PATH.computeIfAbsent(dataPath.toAbsolutePath().normalize(),
                path -> new SecretCipher(path, System.getenv(KEY_ENV)));
    }

    SecretCipher(Path dataPath, String environmentKey) {
        this.dataPath = dataPath;
        this.environmentKey = environmentKey == null || environmentKey.isBlank() ? null : environmentKey.trim();
    }

    /** The cipher of the running application, for code that Spring does not build (JPA converters). */
    public static SecretCipher current() {
        SecretCipher cipher = current;
        if (cipher == null) {
            String path = System.getProperty("associago.data.path", System.getProperty("user.home") + "/.associago");
            cipher = forDataPath(Path.of(path));
        }
        return cipher;
    }

    public static boolean isEncrypted(String value) {
        return value != null && value.startsWith(PREFIX);
    }

    /** Encrypts a secret; null, empty and already encrypted values are returned unchanged. */
    public String encrypt(String plain) {
        if (plain == null || plain.isEmpty() || isEncrypted(plain)) {
            return plain;
        }
        try {
            byte[] iv = new byte[IV_BYTES];
            RANDOM.nextBytes(iv);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            cipher.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(keys().get(0), "AES"), new GCMParameterSpec(TAG_BITS, iv));
            byte[] sealed = cipher.doFinal(plain.getBytes(StandardCharsets.UTF_8));
            return PREFIX + Base64.getEncoder().encodeToString(ByteBuffer.allocate(iv.length + sealed.length)
                    .put(iv).put(sealed).array());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("Secret encryption failed", e);
        }
    }

    /**
     * Decrypts a secret. Plain text from older versions is returned as it is.
     *
     * @throws SecretUnavailableException when no known key opens the value
     */
    public String decrypt(String stored) {
        if (!isEncrypted(stored)) {
            return stored;
        }
        byte[] data;
        try {
            data = Base64.getDecoder().decode(stored.substring(PREFIX.length()));
        } catch (IllegalArgumentException e) {
            throw new SecretUnavailableException();
        }
        if (data.length <= IV_BYTES) {
            throw new SecretUnavailableException();
        }
        for (byte[] key : keys()) {
            try {
                Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
                cipher.init(Cipher.DECRYPT_MODE, new SecretKeySpec(key, "AES"),
                        new GCMParameterSpec(TAG_BITS, data, 0, IV_BYTES));
                return new String(cipher.doFinal(data, IV_BYTES, data.length - IV_BYTES), StandardCharsets.UTF_8);
            } catch (GeneralSecurityException e) {
                // Wrong key: try the next one.
            }
        }
        throw new SecretUnavailableException();
    }

    /** Like {@link #decrypt} but returns null, with a warning, when the secret cannot be opened. */
    public String decryptOrNull(String stored, String what) {
        try {
            return decrypt(stored);
        } catch (SecretUnavailableException e) {
            LOGGER.warn("Secret '{}' cannot be decrypted with the available keys: it must be entered again", what);
            return null;
        }
    }

    // Encryption key first: the keyring one when present, else the key file. Every key decrypts.
    private List<byte[]> keys() {
        List<byte[]> loaded = keys;
        if (loaded != null) {
            return loaded;
        }
        synchronized (this) {
            if (keys == null) {
                List<byte[]> list = new ArrayList<>();
                if (environmentKey != null) {
                    byte[] key = Base64.getDecoder().decode(environmentKey);
                    if (key.length != 32) {
                        throw new IllegalStateException(KEY_ENV + " must be a base64 256-bit key");
                    }
                    list.add(key);
                }
                byte[] fileKey = readKeyFile(list.isEmpty());
                if (fileKey != null) {
                    list.add(fileKey);
                }
                keys = List.copyOf(list);
            }
            return keys;
        }
    }

    // The key file is created only when there is no keyring key; an existing one is always read.
    private byte[] readKeyFile(boolean create) {
        Path file = dataPath.resolve(KEY_FILE);
        try {
            if (Files.exists(file)) {
                byte[] key = Base64.getDecoder().decode(Files.readString(file, StandardCharsets.US_ASCII).trim());
                return key.length == 32 ? key : null;
            }
            if (!create) {
                return null;
            }
            Files.createDirectories(file.getParent());
            byte[] key = new byte[32];
            RANDOM.nextBytes(key);
            Path temporary = Files.createTempFile(file.getParent(), "secret-", ".key");
            try {
                try {
                    Files.setPosixFilePermissions(temporary, PosixFilePermissions.fromString("rw-------"));
                } catch (UnsupportedOperationException ignored) {
                    // Windows: the data folder inherits the user's ACLs.
                }
                Files.writeString(temporary, Base64.getEncoder().encodeToString(key), StandardCharsets.US_ASCII);
                Files.move(temporary, file);
            } finally {
                Files.deleteIfExists(temporary);
            }
            LOGGER.info("No system keyring key: secrets at rest use the key file {}", file);
            return key;
        } catch (IOException e) {
            throw new UncheckedIOException("Secret key file unavailable: " + file, e);
        }
    }
}
