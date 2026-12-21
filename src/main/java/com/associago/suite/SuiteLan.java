package com.associago.suite;

import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.secret.SecretCipher;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.PosixFilePermissions;
import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.web.context.WebServerInitializedEvent;
import org.springframework.boot.web.embedded.tomcat.TomcatWebServer;
import org.springframework.context.ApplicationListener;
import org.springframework.stereotype.Service;

/**
 * The suite on the local network for this installation (contract INT2): off until an administrator turns it on after
 * reading the warning. Its settings and its certificate live in the data folder, never in the database, which a
 * shared MariaDB serves to several computers: {@code suite-lan.json} and the PKCS12 {@code suite-lan.p12}, whose
 * password is encrypted with the installation key. The certificate is never exported; "Regenerate" is its only renewal
 * and ends the pairings made on the local network with the certificate it replaces.
 */
@Service
public class SuiteLan implements ApplicationListener<WebServerInitializedEvent> {

    public static final int DEFAULT_PORT = 47811;
    static final Duration EXPIRY_WARNING = Duration.ofDays(30);
    private static final int MIN_PORT = 1024;
    private static final int MAX_PORT = 65535;
    private static final String SETTINGS = "suite-lan.json";
    private static final String KEYSTORE = "suite-lan.p12";
    private static final Logger LOGGER = LoggerFactory.getLogger(SuiteLan.class);

    private final Path folder;
    private final SecretCipher cipher;
    private final SuiteLanConnector connector;
    private final SuiteLanAddresses addresses;
    private final SuitePeers peers;
    private final ObjectMapper json;
    private String error;

    public SuiteLan(@Value("${associago.data.path}") String dataPath, SecretCipher cipher, SuiteLanConnector connector,
                    SuiteLanAddresses addresses, SuitePeers peers, ObjectMapper json) {
        this.folder = Path.of(dataPath);
        this.cipher = cipher;
        this.connector = connector;
        this.addresses = addresses;
        this.peers = peers;
        this.json = json;
    }

    /** When the app's web server is up, the connector starts again if the switch was left on. */
    @Override
    public synchronized void onApplicationEvent(WebServerInitializedEvent event) {
        if (event.getApplicationContext().getServerNamespace() != null || !(event.getWebServer() instanceof TomcatWebServer web)) {
            return;
        }
        connector.attach(web.getTomcat());
        ObjectNode settings = settings();
        if (settings.path("enabled").asBoolean(false)) {
            try {
                listen(settings);
            } catch (LocalizedException e) {
                error = e.getCode();
                LOGGER.warn("[Suite] The local network stays off: {}", e.getCode());
            }
        }
    }

    public boolean listening() {
        return connector.localPort() > 0;
    }

    /** The address the other app calls on the local network, or null while this app does not listen there. */
    public synchronized String baseUrl() {
        if (!listening()) {
            return null;
        }
        return "https://" + SuiteLanAddresses.host(settings().path("address").asText()) + ":" + connector.localPort()
                + SuiteAddress.PATH;
    }

    /** SHA-256 of this installation's certificate (64 upper-case hex characters), or null before the first one. */
    public synchronized String fingerprint() {
        X509Certificate certificate = certificate();
        return certificate == null ? null : SuiteCertificate.fingerprint(certificate);
    }

    /** What Settings › Suite › Local network shows. */
    public synchronized Map<String, Object> view() {
        ObjectNode settings = settings();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("enabled", settings.path("enabled").asBoolean(false));
        out.put("listening", listening());
        out.put("address", settings.hasNonNull("address") ? settings.get("address").asText() : null);
        out.put("port", settings.path("port").asInt(DEFAULT_PORT));
        out.put("candidates", addresses.candidates());
        out.put("baseUrl", baseUrl());
        X509Certificate certificate = certificate();
        out.put("fingerprint", certificate == null ? null : SuiteCertificate.grouped(SuiteCertificate.fingerprint(certificate)));
        out.put("expiresAt", certificate == null ? null : certificate.getNotAfter().toInstant().toString());
        out.put("expiresSoon", certificate != null
                && certificate.getNotAfter().toInstant().isBefore(Instant.now().plus(EXPIRY_WARNING)));
        out.put("error", error);
        return out;
    }

    /**
     * Turns the local network on at {@code address}:{@code port}, the warning read ({@code acknowledged}), or off. The
     * first time it makes the certificate.
     */
    public synchronized Map<String, Object> set(boolean on, String address, Integer port, boolean acknowledged) {
        ObjectNode settings = settings();
        if (!on) {
            connector.stop();
            settings.put("enabled", false);
            error = null;
            save(settings);
            return view();
        }
        if (!acknowledged) {
            throw new LocalizedException("suite.lanWarning");
        }
        int chosen = port == null ? DEFAULT_PORT : port;
        if (chosen < MIN_PORT || chosen > MAX_PORT) {
            throw new LocalizedException("suite.lanPort");
        }
        if (address == null || !addresses.candidates().contains(address)) {
            throw new LocalizedException("suite.lanAddress");
        }
        settings.put("address", address);
        settings.put("port", chosen);
        if (certificate() == null) {
            issue(settings);
            save(settings);
        }
        listen(settings);
        settings.put("enabled", true);
        settings.put("enabledAt", Instant.now().toString());
        error = null;
        save(settings);
        return view();
    }

    /**
     * A new certificate. The pairings made on the local network with the certificate it replaces end, as the other
     * app no longer recognizes this one; it answers with how many ended.
     */
    public synchronized int regenerate() {
        ObjectNode settings = settings();
        String previous = fingerprint();
        issue(settings);
        save(settings);
        int ended = previous == null ? 0 : peers.revokeLan(previous, LocalDateTime.now(ZoneOffset.UTC).withNano(0));
        if (listening()) {
            listen(settings);
        }
        return ended;
    }

    private void listen(ObjectNode settings) {
        String address = settings.path("address").asText("");
        if (!addresses.candidates().contains(address)) {
            throw new LocalizedException("suite.lanAddress");
        }
        String password = password(settings);
        KeyStore keys = keyStore(password);
        if (keys == null) {
            throw new LocalizedException("suite.lanCertificate");
        }
        connector.start(address, settings.path("port").asInt(DEFAULT_PORT), keys, password);
    }

    private void issue(ObjectNode settings) {
        String installation = settings.path("installationId").asText("");
        if (installation.isEmpty()) {
            installation = UUID.randomUUID().toString();
            settings.put("installationId", installation);
        }
        SuiteCertificate.Issued issued = SuiteCertificate.issue(SuitePairingService.APP + "-" + installation, Instant.now());
        byte[] random = new byte[24];
        new SecureRandom().nextBytes(random);
        String password = Base64.getUrlEncoder().withoutPadding().encodeToString(random);
        try {
            KeyStore keys = KeyStore.getInstance("PKCS12");
            keys.load(null, null);
            keys.setKeyEntry(SuiteLanConnector.ALIAS, issued.key(), password.toCharArray(), new Certificate[] {issued.certificate()});
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            keys.store(out, password.toCharArray());
            write(KEYSTORE, out.toByteArray());
        } catch (GeneralSecurityException | IOException e) {
            throw new IllegalStateException("The certificate could not be kept", e);
        }
        settings.put("keystore", cipher.encrypt(password));
    }

    private X509Certificate certificate() {
        KeyStore keys = keyStore(password(settings()));
        try {
            return keys == null ? null : (X509Certificate) keys.getCertificate(SuiteLanConnector.ALIAS);
        } catch (GeneralSecurityException e) {
            return null;
        }
    }

    private String password(ObjectNode settings) {
        String sealed = settings.hasNonNull("keystore") ? settings.get("keystore").asText() : null;
        return sealed == null ? null : cipher.decryptOrNull(sealed, "suite certificate");
    }

    private KeyStore keyStore(String password) {
        Path file = folder.resolve(KEYSTORE);
        if (password == null || !Files.isRegularFile(file)) {
            return null;
        }
        try {
            KeyStore keys = KeyStore.getInstance("PKCS12");
            keys.load(new ByteArrayInputStream(Files.readAllBytes(file)), password.toCharArray());
            return keys;
        } catch (GeneralSecurityException | IOException e) {
            return null;
        }
    }

    private ObjectNode settings() {
        Path file = folder.resolve(SETTINGS);
        try {
            if (Files.isRegularFile(file) && json.readTree(file.toFile()) instanceof ObjectNode node) {
                return node;
            }
        } catch (IOException e) {
            LOGGER.warn("[Suite] {} is unreadable: the local network starts from its defaults", SETTINGS);
        }
        return json.createObjectNode();
    }

    private void save(ObjectNode settings) {
        try {
            write(SETTINGS, json.writerWithDefaultPrettyPrinter().writeValueAsBytes(settings));
        } catch (IOException e) {
            throw new IllegalStateException("The local network settings could not be kept", e);
        }
    }

    /** Written beside and moved in place, readable by this user only where the file system allows it. */
    private void write(String name, byte[] bytes) throws IOException {
        Files.createDirectories(folder);
        Path temporary = Files.createTempFile(folder, name, ".tmp");
        try {
            Files.write(temporary, bytes);
            try {
                Files.setPosixFilePermissions(temporary, PosixFilePermissions.fromString("rw-------"));
            } catch (UnsupportedOperationException notPosix) {
                // Windows: the data folder is already the user's own.
            }
            Files.move(temporary, folder.resolve(name), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
        } finally {
            Files.deleteIfExists(temporary);
        }
    }
}
