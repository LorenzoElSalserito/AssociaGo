package com.associago.storage;

import com.associago.association.repository.AssociationRepository;
import com.associago.document.DocumentExportService;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.secret.SecretCipher;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.annotation.PreDestroy;
import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.Executor;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Copies of backups and exported documents on the user's own WebDAV server (suite contract "Suite remote
 * storage v1"). The settings belong to this installation, like the database ones, and live in a file of the
 * data folder with the password encrypted. Copies run in the background after the local operation, never
 * instead of it; a failure is kept as a status for Settings and the backup is tried again at the next check.
 */
@Service
public class RemoteStorageService {

    static final String APP_FOLDER = "AssociaGo";
    static final String DEFAULT_FOLDER = "Suite";
    static final String WEBDAV = "webdav";
    static final String FOLDER = "folder";
    static final String AUTO_PREFIX = "associago_auto_";
    private static final String FILE = "remote-storage.json";
    private static final String STATUS_FILE = "remote-storage-status.json";
    private static final String UPLOADING = ".uploading";
    private static final String SIDECAR = ".sha256";
    private static final int MAX_SUFFIX = 100;
    private static final Pattern PIN = Pattern.compile("sha256:[0-9a-f]{64}");
    private static final Set<String> NOT_REACHED = Set.of("unreachable", "timeout", "untrustedCertificate",
            "certificateChanged", "invalidUrl", "insecureHttp");
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Logger log = LoggerFactory.getLogger(RemoteStorageService.class);

    /** The settings as stored and as sent by the renderer (an empty password keeps the saved one). */
    public record Settings(boolean enabled, String provider, String url, String username, String password, String path,
                           String folder, String pinnedFingerprint, boolean copyBackups, boolean copyDocuments) {
    }

    /** What the renderer sees: the settings without the password, and how the last copies went (UTC). */
    public record View(boolean configured, boolean enabled, String provider, String url, String username,
                       boolean hasPassword, String path, String folder, String pinnedFingerprint, boolean copyBackups, boolean copyDocuments,
                       boolean insecureHttp, LocalDateTime lastSuccessAt, String lastFile, String lastError,
                       LocalDateTime lastErrorAt) {
    }

    /** The answer of the connection test, with a stable error code of the contract when it failed. */
    public record TestResult(boolean reachable, boolean writable, String tlsFingerprint, boolean nextcloud,
                             String suggestedUrl, String error) {
    }

    /** How the last copies went, kept across restarts. */
    public record Status(LocalDateTime lastSuccessAt, String lastFile, String lastError, LocalDateTime lastErrorAt) {
    }

    private final Path settingsFile;
    private final Path statusFile;
    private final SecretCipher cipher;
    private final AssociationRepository associations;
    private final Executor executor;
    private final Clock clock;
    private final ObjectMapper json = new ObjectMapper().findAndRegisterModules();
    private volatile Path pendingBackup;
    private volatile Integer pendingKeep;

    @Autowired
    public RemoteStorageService(@Value("${associago.data.path}") String dataPath, SecretCipher cipher,
                                AssociationRepository associations) {
        this(Path.of(dataPath), cipher, associations, Executors.newSingleThreadExecutor(task -> {
            Thread thread = new Thread(task, "remote-storage");
            thread.setDaemon(true);
            return thread;
        }), Clock.systemUTC());
    }

    RemoteStorageService(Path dataPath, SecretCipher cipher, AssociationRepository associations, Executor executor,
                         Clock clock) {
        this.settingsFile = dataPath.resolve(FILE);
        this.statusFile = dataPath.resolve(STATUS_FILE);
        this.cipher = cipher;
        this.associations = associations;
        this.executor = executor;
        this.clock = clock;
    }

    @PreDestroy
    void stop() {
        if (executor instanceof ExecutorService service) {
            service.shutdown();
        }
    }

    public View view() {
        Settings settings = stored();
        Status status = status();
        if (settings == null) {
            return new View(false, false, WEBDAV, "", "", false, "", DEFAULT_FOLDER, null, true, true, false,
                    status.lastSuccessAt(), status.lastFile(), status.lastError(), status.lastErrorAt());
        }
        return new View(true, settings.enabled(), settings.provider(), settings.url(), settings.username(),
                settings.password() != null && !settings.password().isEmpty(), settings.path(), settings.folder(),
                settings.pinnedFingerprint(), settings.copyBackups(), settings.copyDocuments(),
                settings.url().toLowerCase(Locale.ROOT).startsWith("http:"),
                status.lastSuccessAt(), status.lastFile(), status.lastError(), status.lastErrorAt());
    }

    /** The test of the contract: the root answers, the folders exist or are created, a probe file is written and removed. */
    public TestResult test(Settings input) {
        Settings settings = checked(withSavedPassword(input));
        RemoteTarget target;
        try {
            target = target(settings);
        } catch (RemoteStorageException e) {
            return new TestResult(false, false, null, false, null, e.getCode());
        }
        boolean nextcloud = false;
        String suggested = null;
        if (target instanceof WebDavTarget webdav && !webdav.client().root().getPath().contains("/remote.php/")) {
            URI origin = webdav.client().root().resolve("/");
            try {
                nextcloud = webdav.client().get(origin.resolve("status.php")).map(body -> body.contains("\"productname\"")
                        || body.contains("Nextcloud")).orElse(false);
            } catch (RemoteStorageException e) {
                nextcloud = false;
            }
            if (nextcloud) {
                suggested = origin + "remote.php/dav/files/"
                        + URLEncoder.encode(settings.username(), StandardCharsets.UTF_8).replace("+", "%20") + "/";
            }
        }
        try {
            if (!target.rootExists()) {
                throw new RemoteStorageException(target instanceof FolderTarget ? "unreachable" : "notWebdav");
            }
            List<String> app = appFolder(settings);
            folders(target, app);
            List<String> probe = append(app, "." + "associago-probe-" + HexFormat.of().formatHex(randomBytes()));
            target.write(probe, new RemoteTarget.Content(null, "probe".getBytes(StandardCharsets.UTF_8), null));
            target.delete(probe);
            return new TestResult(true, true, target.seenFingerprint(), nextcloud, suggested, null);
        } catch (RemoteStorageException e) {
            String fingerprint = e.getFingerprint() != null ? e.getFingerprint() : target.seenFingerprint();
            return new TestResult(!NOT_REACHED.contains(e.getCode()), false, fingerprint, nextcloud, suggested, e.getCode());
        }
    }

    /** Saves the settings; switched on, they must pass the test first. */
    public View save(Settings input) throws IOException {
        Settings settings = checked(withSavedPassword(input));
        if (settings.enabled()) {
            TestResult result = test(settings);
            if (result.error() != null) {
                throw new LocalizedException("error.remoteStorage." + result.error());
            }
        }
        Files.createDirectories(settingsFile.getParent());
        Settings stored = new Settings(settings.enabled(), settings.provider(), settings.url(), settings.username(),
                cipher.encrypt(settings.password()), settings.path(), settings.folder(), settings.pinnedFingerprint(),
                settings.copyBackups(), settings.copyDocuments());
        json.writeValue(settingsFile.toFile(), stored);
        restrictToOwner(settingsFile);
        return view();
    }

    /** Forgets the server and its password; nothing is deleted on the server. */
    public View remove() throws IOException {
        Files.deleteIfExists(settingsFile);
        Files.deleteIfExists(statusFile);
        pendingBackup = null;
        return view();
    }

    /**
     * Copies a backup to {@code <folder>/AssociaGo/backups/} in the background. With {@code keep}, the copy
     * is automatic and only that many automatic copies are kept on the server too.
     */
    public void copyBackup(Path file, Integer keep) {
        Settings settings = active();
        if (settings == null || !settings.copyBackups() || file == null) {
            return;
        }
        executor.execute(() -> {
            try {
                RemoteTarget target = target(settings);
                List<String> folder = append(appFolder(settings), "backups");
                folders(target, folder);
                String name = upload(target, folder, file.getFileName().toString(),
                        new RemoteTarget.Content(file, null, sha256(file)), Files.size(file));
                if (keep != null) {
                    prune(target, folder, keep);
                }
                pendingBackup = null;
                succeeded(name);
            } catch (RemoteStorageException | IOException e) {
                pendingBackup = file;
                pendingKeep = keep;
                failed(e);
            }
        });
    }

    /** Copies an exported document to its association's folder, once the export is committed. */
    public void copyDocument(Long associationId, String fileName, byte[] bytes, String sha256, LocalDateTime generatedAt) {
        Settings settings = active();
        if (settings == null || !settings.copyDocuments() || bytes == null || fileName == null) {
            return;
        }
        Runnable upload = () -> executor.execute(() -> {
            try {
                RemoteTarget target = target(settings);
                List<String> folder = append(append(associationFolder(target, settings, associationId), "documents"),
                        Integer.toString(generatedAt.getYear()));
                folders(target, folder);
                String name = upload(target, folder, fileName, new RemoteTarget.Content(null, bytes, sha256), bytes.length);
                succeeded(name);
            } catch (RemoteStorageException e) {
                failed(e);
            }
        });
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    upload.run();
                }
            });
        } else {
            upload.run();
        }
    }

    /** A backup whose copy failed is tried again at the next hourly check. */
    @Scheduled(initialDelayString = "${associago.backup.initial-delay:PT10M}", fixedDelayString = "${associago.backup.check-interval:PT1H}")
    public void retryPending() {
        Path file = pendingBackup;
        if (file != null && Files.isRegularFile(file)) {
            copyBackup(file, pendingKeep);
        }
    }

    public Status status() {
        if (Files.isRegularFile(statusFile)) {
            try {
                return json.readValue(statusFile.toFile(), Status.class);
            } catch (IOException e) {
                log.warn("Remote storage status unreadable: {}", e.getMessage());
            }
        }
        return new Status(null, null, null, null);
    }

    /**
     * The upload of the contract: write under a temporary name, rename without overwriting (a taken name gets
     * {@code _2}, {@code _3}…), size checked, then the {@code .sha256} sidecar. Returns the final name.
     */
    static String upload(RemoteTarget target, List<String> folder, String name, RemoteTarget.Content content, long size) {
        List<String> temporary = append(folder, name + UPLOADING);
        target.write(temporary, content);
        String finalName = null;
        for (int attempt = 1; attempt <= MAX_SUFFIX && finalName == null; attempt++) {
            String candidate = attempt == 1 ? name : withSuffix(name, attempt);
            if (target.move(temporary, append(folder, candidate))) {
                finalName = candidate;
            }
        }
        if (finalName == null) {
            target.delete(temporary);
            throw new RemoteStorageException("verifyFailed");
        }
        if (target.length(append(folder, finalName)).orElse(-1L) != size) {
            throw new RemoteStorageException("verifyFailed");
        }
        if (content.sha256() != null) {
            target.write(append(folder, finalName + SIDECAR), new RemoteTarget.Content(null,
                    (content.sha256() + "  " + finalName + "\n").getBytes(StandardCharsets.UTF_8), null));
        }
        return finalName;
    }

    static String withSuffix(String name, int number) {
        int dot = name.lastIndexOf('.');
        return dot <= 0 ? name + "_" + number : name.substring(0, dot) + "_" + number + name.substring(dot);
    }

    /** Keeps the newest {@code keep} automatic copies on the server, with their sidecars; nothing else is deleted. */
    static void prune(RemoteTarget target, List<String> folder, int keep) {
        List<String> copies = target.list(folder).stream()
                .filter(entry -> !entry.collection())
                .map(RemoteTarget.Entry::name)
                .filter(name -> name.startsWith(AUTO_PREFIX) && !name.endsWith(SIDECAR) && !name.endsWith(UPLOADING))
                .sorted(Comparator.reverseOrder())
                .toList();
        for (String old : copies.subList(Math.min(keep, copies.size()), copies.size())) {
            target.delete(append(folder, old));
            target.delete(append(folder, old + SIDECAR));
        }
    }

    // <folder>/AssociaGo/<id>_<slug>: looked up by the id prefix, so a renamed association keeps its folder.
    private List<String> associationFolder(RemoteTarget target, Settings settings, Long associationId) {
        List<String> app = appFolder(settings);
        folders(target, app);
        String prefix = associationId + "_";
        for (RemoteTarget.Entry entry : target.list(app)) {
            if (entry.collection() && entry.name().startsWith(prefix)) {
                return append(app, entry.name());
            }
        }
        String name = associations.findById(associationId).map(a -> a.getName()).orElse("");
        String slug = DocumentExportService.slug(name);
        return append(app, prefix + (slug.isEmpty() ? "association" : slug));
    }

    private static void folders(RemoteTarget target, List<String> segments) {
        for (int i = 1; i <= segments.size(); i++) {
            target.mkdir(segments.subList(0, i));
        }
    }

    private static List<String> appFolder(Settings settings) {
        List<String> segments = new ArrayList<>(List.of(settings.folder().split("/")));
        segments.add(APP_FOLDER);
        return segments;
    }

    private static List<String> append(List<String> segments, String name) {
        List<String> result = new ArrayList<>(segments);
        result.add(name);
        return result;
    }

    private static RemoteTarget target(Settings settings) {
        if (FOLDER.equals(settings.provider())) {
            return new FolderTarget(Path.of(settings.path()));
        }
        return new WebDavTarget(new WebDavClient(settings.url(), settings.username(), settings.password(),
                settings.pinnedFingerprint()));
    }

    /** The saved settings with the password decrypted, when the copies are switched on. */
    private Settings active() {
        Settings settings = stored();
        return settings != null && settings.enabled() ? settings : null;
    }

    private Settings stored() {
        if (!Files.isRegularFile(settingsFile)) {
            return null;
        }
        try {
            Settings saved = json.readValue(settingsFile.toFile(), Settings.class);
            return new Settings(saved.enabled(), saved.provider() == null ? WEBDAV : saved.provider(), saved.url(),
                    saved.username(), cipher.decrypt(saved.password()), saved.path(), saved.folder(),
                    saved.pinnedFingerprint(), saved.copyBackups(), saved.copyDocuments());
        } catch (IOException | RuntimeException e) {
            log.warn("Remote storage settings unreadable: {}", e.getMessage());
            return null;
        }
    }

    // An empty password keeps the saved one, but only for the same server and user (as for the database).
    private Settings withSavedPassword(Settings input) {
        if (input == null) {
            throw new LocalizedException("error.remoteStorage.invalidUrl");
        }
        if (FOLDER.equals(input.provider()) || input.password() != null && !input.password().isEmpty()) {
            return input;
        }
        Settings saved = stored();
        String password = saved != null && Objects.equals(saved.url(), trim(input.url()))
                && Objects.equals(saved.username(), trim(input.username())) ? saved.password() : null;
        return new Settings(input.enabled(), input.provider(), input.url(), input.username(), password, input.path(),
                input.folder(), input.pinnedFingerprint(), input.copyBackups(), input.copyDocuments());
    }

    private static Settings checked(Settings input) {
        String provider = input.provider() == null || input.provider().isBlank() ? WEBDAV : input.provider().trim();
        if (FOLDER.equals(provider)) {
            String path = trim(input.path());
            if (path.isEmpty() || !Path.of(path).isAbsolute()) {
                throw new LocalizedException("error.remoteStorage.invalidPath");
            }
            return new Settings(input.enabled(), FOLDER, "", "", null, Path.of(path).normalize().toString(),
                    folder(input.folder()), null, input.copyBackups(), input.copyDocuments());
        }
        if (!WEBDAV.equals(provider)) {
            throw new LocalizedException("error.remoteStorage.invalidUrl");
        }
        String url = trim(input.url());
        try {
            WebDavClient.root(url);
        } catch (RemoteStorageException e) {
            throw new LocalizedException("error.remoteStorage.invalidUrl");
        }
        String username = trim(input.username());
        if (username.isEmpty()) {
            throw new LocalizedException("error.remoteStorage.usernameRequired");
        }
        String pin = trim(input.pinnedFingerprint()).toLowerCase(Locale.ROOT);
        if (!pin.isEmpty() && !PIN.matcher(pin).matches()) {
            throw new LocalizedException("error.remoteStorage.invalidFingerprint");
        }
        return new Settings(input.enabled(), WEBDAV, url, username, input.password(), "", folder(input.folder()),
                pin.isEmpty() ? null : pin, input.copyBackups(), input.copyDocuments());
    }

    /** The base folder: segments without empty, "." or ".." parts and without control characters. */
    static String folder(String value) {
        List<String> segments = new ArrayList<>();
        for (String part : trim(value).split("/")) {
            String segment = part.trim();
            if (segment.isEmpty()) {
                continue;
            }
            if (segment.equals(".") || segment.equals("..") || segment.chars().anyMatch(Character::isISOControl)
                    || segment.contains("\\")) {
                throw new LocalizedException("error.remoteStorage.invalidFolder");
            }
            segments.add(segment);
        }
        return segments.isEmpty() ? DEFAULT_FOLDER : String.join("/", segments);
    }

    private static String trim(String value) {
        return value == null ? "" : value.trim();
    }

    private synchronized void succeeded(String name) {
        Status previous = status();
        write(new Status(now(), name, null, previous.lastErrorAt()));
        log.info("Remote copy written: {}", name);
    }

    private synchronized void failed(Exception error) {
        String code = error instanceof RemoteStorageException remote ? remote.getCode()
                : error instanceof IOException io ? FolderTarget.translate(io).getCode() : "unreachable";
        Status previous = status();
        write(new Status(previous.lastSuccessAt(), previous.lastFile(), code, now()));
        log.warn("Remote copy failed: {}", code);
    }

    private void write(Status status) {
        try {
            Files.createDirectories(statusFile.getParent());
            json.writeValue(statusFile.toFile(), status);
        } catch (IOException e) {
            log.warn("Remote storage status not saved: {}", e.getMessage());
        }
    }

    private LocalDateTime now() {
        return LocalDateTime.now(clock).withNano(0);
    }

    private static byte[] randomBytes() {
        byte[] bytes = new byte[8];
        RANDOM.nextBytes(bytes);
        return bytes;
    }

    private static String sha256(Path file) throws IOException {
        try (InputStream in = Files.newInputStream(file)) {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] buffer = new byte[64 * 1024];
            for (int read = in.read(buffer); read > 0; read = in.read(buffer)) {
                digest.update(buffer, 0, read);
            }
            return HexFormat.of().formatHex(digest.digest());
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static void restrictToOwner(Path file) {
        try {
            Files.setPosixFilePermissions(file, java.nio.file.attribute.PosixFilePermissions.fromString("rw-------"));
        } catch (UnsupportedOperationException | IOException e) {
            // Not a POSIX file system (Windows): the user profile folder already protects it.
        }
    }
}
