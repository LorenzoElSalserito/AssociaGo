package com.associago.shared.secret;

import com.associago.config.AppConfig;
import com.associago.config.AppConfigManager;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermissions;
import java.util.Base64;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** B-07 / ADR-017: secrets at rest are encrypted, plain text from older versions still reads. */
class SecretCipherTests {

    private static String key() {
        byte[] key = new byte[32];
        new java.security.SecureRandom().nextBytes(key);
        return Base64.getEncoder().encodeToString(key);
    }

    @Test
    void roundTripIsRandomisedAndLeavesPlainTextReadable(@TempDir Path dir) {
        SecretCipher cipher = new SecretCipher(dir, null);
        String first = cipher.encrypt("Pass-word è 1!");
        String second = cipher.encrypt("Pass-word è 1!");
        assertThat(first).startsWith(SecretCipher.PREFIX).doesNotContain("Pass-word").isNotEqualTo(second);
        assertThat(cipher.decrypt(first)).isEqualTo("Pass-word è 1!");
        assertThat(cipher.decrypt("legacy-plain")).isEqualTo("legacy-plain");
        assertThat(cipher.encrypt(first)).isEqualTo(first);
        assertThat(cipher.encrypt(null)).isNull();
        assertThat(cipher.encrypt("")).isEmpty();
    }

    @Test
    void withoutKeyringTheKeyFileIsPrivate(@TempDir Path dir) throws Exception {
        new SecretCipher(dir, null).encrypt("x");
        Path file = dir.resolve(SecretCipher.KEY_FILE);
        assertThat(PosixFilePermissions.toString(Files.getPosixFilePermissions(file))).isEqualTo("rw-------");
        assertThat(Base64.getDecoder().decode(Files.readString(file).trim())).hasSize(32);
    }

    @Test
    void keyringKeyCreatesNoFileAndBothKeysStayReadable(@TempDir Path dir) {
        String withFile = new SecretCipher(dir, null).encrypt("old");
        SecretCipher keyring = new SecretCipher(dir, key());
        String withKeyring = keyring.encrypt("new");
        // Encrypted with the file key before the keyring existed: still opens.
        assertThat(keyring.decrypt(withFile)).isEqualTo("old");
        assertThat(keyring.decrypt(withKeyring)).isEqualTo("new");

        Path fresh = dir.resolve("fresh");
        new SecretCipher(fresh, key()).encrypt("y");
        assertThat(Files.exists(fresh.resolve(SecretCipher.KEY_FILE))).isFalse();
    }

    @Test
    void foreignOrDamagedValuesAreUnavailableNotGarbage(@TempDir Path dir) {
        String foreign = new SecretCipher(dir.resolve("a"), key()).encrypt("secret");
        SecretCipher other = new SecretCipher(dir.resolve("b"), key());
        assertThatThrownBy(() -> other.decrypt(foreign)).isInstanceOf(SecretUnavailableException.class);
        assertThatThrownBy(() -> other.decrypt(SecretCipher.PREFIX + "%%%")).isInstanceOf(SecretUnavailableException.class);
        assertThat(other.decryptOrNull(foreign, "test")).isNull();
    }

    @Test
    void configJsonPasswordIsEncryptedOnDiskAndPlainInMemory(@TempDir Path dir) throws Exception {
        Files.writeString(dir.resolve("config.json"),
                "{\"dbType\":\"MARIADB\",\"dbUser\":\"u\",\"dbPassword\":\"Remote-Secret-1\",\"configured\":true}");
        AppConfigManager manager = new AppConfigManager();
        ReflectionTestUtils.setField(manager, "dataPath", dir.toString());

        AppConfig loaded = manager.loadConfig();
        assertThat(loaded.getDbPassword()).isEqualTo("Remote-Secret-1");
        // An older plain-text file is rewritten encrypted at the first read.
        Map<?, ?> onDisk = new ObjectMapper().readValue(dir.resolve("config.json").toFile(), Map.class);
        assertThat((String) onDisk.get("dbPassword")).startsWith(SecretCipher.PREFIX);
        assertThat(Files.readString(dir.resolve("config.json"))).doesNotContain("Remote-Secret-1");

        loaded.setDbPassword("Changed-2");
        manager.saveConfig(loaded);
        assertThat(loaded.getDbPassword()).isEqualTo("Changed-2");
        assertThat(Files.readString(dir.resolve("config.json"))).doesNotContain("Changed-2");
        assertThat(manager.loadConfig().getDbPassword()).isEqualTo("Changed-2");
    }
}
