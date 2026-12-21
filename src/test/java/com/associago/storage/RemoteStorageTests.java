package com.associago.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.associago.association.Association;
import com.associago.association.repository.AssociationRepository;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.secret.SecretCipher;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

/** Suite remote storage v1 against an in-memory WebDAV server: test, save, copies, retention, names, TLS pin. */
class RemoteStorageTests {

    private static final String USER = "anna";
    private static final String PASSWORD = "app-password-1";

    @TempDir
    Path data;

    private final AssociationRepository associations = mock(AssociationRepository.class);

    private RemoteStorageService service() {
        return new RemoteStorageService(data, SecretCipher.forDataPath(data), associations, Runnable::run, Clock.systemUTC());
    }

    private static RemoteStorageService.Settings settings(String url, String password, String pin) {
        return new RemoteStorageService.Settings(true, "webdav", url, USER, password, null, "Suite", pin, true, true);
    }

    @Test
    void testCreatesTheFoldersLeavesNoProbeAndSavesThePasswordEncrypted() throws Exception {
        try (FakeWebDavServer server = new FakeWebDavServer(USER, PASSWORD, null)) {
            RemoteStorageService service = service();
            RemoteStorageService.TestResult result = service.test(settings(server.url(), PASSWORD, null));
            assertThat(result.error()).isNull();
            assertThat(result.reachable()).isTrue();
            assertThat(result.writable()).isTrue();
            assertThat(server.folders).contains("/dav/Suite", "/dav/Suite/AssociaGo");
            assertThat(server.files).isEmpty();

            RemoteStorageService.View view = service.save(settings(server.url(), PASSWORD, null));
            assertThat(view.enabled()).isTrue();
            assertThat(view.hasPassword()).isTrue();
            assertThat(view.insecureHttp()).isTrue();
            String stored = Files.readString(data.resolve("remote-storage.json"));
            assertThat(stored).doesNotContain(PASSWORD).contains(SecretCipher.PREFIX);

            // An empty password keeps the saved one only for the same server and user.
            assertThat(service.test(settings(server.url(), "", null)).error()).isNull();
            RemoteStorageService.Settings otherUser = new RemoteStorageService.Settings(true, "webdav", server.url(), "bruno", "",
                    null, "Suite", null, true, true);
            assertThat(service.test(otherUser).error()).isEqualTo("unauthorized");
        }
    }

    @Test
    void errorsUseTheStableCodesOfTheContract() throws Exception {
        try (FakeWebDavServer server = new FakeWebDavServer(USER, PASSWORD, null)) {
            RemoteStorageService service = service();
            assertThat(service.test(settings(server.url(), "wrong", null)).error()).isEqualTo("unauthorized");
            server.forcedStatus = 507;
            assertThat(service.test(settings(server.url(), PASSWORD, null)).error()).isEqualTo("quotaExceeded");
            server.forcedStatus = 403;
            assertThat(service.test(settings(server.url(), PASSWORD, null)).error()).isEqualTo("forbidden");
            server.forcedStatus = 0;
            server.plainWebsite = true;
            assertThat(service.test(settings(server.url(), PASSWORD, null)).error()).isEqualTo("notWebdav");
            assertThatThrownBy(() -> service.save(settings(server.url(), PASSWORD, null)))
                    .isInstanceOf(LocalizedException.class).hasMessage("error.remoteStorage.notWebdav");
        }
        RemoteStorageService service = service();
        RemoteStorageService.TestResult publicHttp = service.test(settings("http://8.8.8.8/dav/", PASSWORD, null));
        assertThat(publicHttp.error()).isEqualTo("insecureHttp");
        assertThat(publicHttp.reachable()).isFalse();
        assertThatThrownBy(() -> service.test(settings("ftp://example.org/", PASSWORD, null)))
                .isInstanceOf(LocalizedException.class).hasMessage("error.remoteStorage.invalidUrl");
        assertThatThrownBy(() -> RemoteStorageService.folder("Suite/../etc"))
                .isInstanceOf(LocalizedException.class).hasMessage("error.remoteStorage.invalidFolder");
        assertThat(RemoteStorageService.folder(" /Archivio//Associazione/ ")).isEqualTo("Archivio/Associazione");
        assertThat(RemoteStorageService.folder("")).isEqualTo("Suite");
    }

    @Test
    void backupsAreCopiedWithSidecarAndOnlyOwnAutomaticCopiesArePruned() throws Exception {
        try (FakeWebDavServer server = new FakeWebDavServer(USER, PASSWORD, null)) {
            RemoteStorageService service = service();
            service.save(settings(server.url(), PASSWORD, null));
            Path manual = backup("associago_backup_20261201_100000_a.db", "manual");
            service.copyBackup(manual, null);
            for (int day = 1; day <= 3; day++) {
                service.copyBackup(backup("associago_auto_2026121" + day + "_030000_x.db", "auto " + day), 2);
            }
            String folder = "/dav/Suite/AssociaGo/backups";
            assertThat(server.children(folder)).containsExactly(
                    "associago_auto_20261212_030000_x.db", "associago_auto_20261212_030000_x.db.sha256",
                    "associago_auto_20261213_030000_x.db", "associago_auto_20261213_030000_x.db.sha256",
                    "associago_backup_20261201_100000_a.db", "associago_backup_20261201_100000_a.db.sha256");
            String sha = sha256("manual".getBytes(StandardCharsets.UTF_8));
            assertThat(new String(server.files.get(folder + "/associago_backup_20261201_100000_a.db.sha256"), StandardCharsets.UTF_8))
                    .isEqualTo(sha + "  associago_backup_20261201_100000_a.db\n");
            assertThat(server.checksums.get(folder + "/associago_backup_20261201_100000_a.db")).isEqualTo("SHA256:" + sha);
            assertThat(service.status().lastError()).isNull();
            assertThat(service.status().lastFile()).isEqualTo("associago_auto_20261213_030000_x.db");
        }
    }

    @Test
    void documentsGoToTheAssociationFolderByIdAndNeverOverwrite() throws Exception {
        Association association = new Association();
        association.setName("Circolo Città Aperta");
        when(associations.findById(7L)).thenReturn(Optional.of(association));
        try (FakeWebDavServer server = new FakeWebDavServer(USER, PASSWORD, null)) {
            RemoteStorageService service = service();
            service.save(settings(server.url(), PASSWORD, null));
            byte[] pdf = "%PDF-1".getBytes(StandardCharsets.UTF_8);
            LocalDateTime at = LocalDateTime.of(2026, 12, 13, 10, 0);
            service.copyDocument(7L, "ricevuta_42_20261213_100000.pdf", pdf, sha256(pdf), at);
            service.copyDocument(7L, "ricevuta_42_20261213_100000.pdf", pdf, sha256(pdf), at);
            association.setName("Nuovo nome");
            service.copyDocument(7L, "verbale_20261213_100000.pdf", pdf, sha256(pdf), at);

            assertThat(server.children("/dav/Suite/AssociaGo")).containsExactly("7_circolo-citta-aperta/");
            assertThat(server.children("/dav/Suite/AssociaGo/7_circolo-citta-aperta/documents/2026")).containsExactly(
                    "ricevuta_42_20261213_100000.pdf", "ricevuta_42_20261213_100000.pdf.sha256",
                    "ricevuta_42_20261213_100000_2.pdf", "ricevuta_42_20261213_100000_2.pdf.sha256",
                    "verbale_20261213_100000.pdf", "verbale_20261213_100000.pdf.sha256");
        }
    }

    @Test
    void failedCopiesAreKeptAsStatusAndNothingIsCopiedWhenSwitchedOff() throws Exception {
        try (FakeWebDavServer server = new FakeWebDavServer(USER, PASSWORD, null)) {
            RemoteStorageService service = service();
            service.save(settings(server.url(), PASSWORD, null));
            server.forcedStatus = 507;
            service.copyBackup(backup("associago_auto_20261213_030000_x.db", "x"), 7);
            assertThat(service.status().lastError()).isEqualTo("quotaExceeded");
            assertThat(service.view().lastError()).isEqualTo("quotaExceeded");
            server.forcedStatus = 0;
            service.retryPending();
            assertThat(service.status().lastError()).isNull();
            assertThat(server.children("/dav/Suite/AssociaGo/backups")).hasSize(2);

            service.save(new RemoteStorageService.Settings(false, "webdav", server.url(), USER, "", null, "Suite", null, true, true));
            service.copyBackup(backup("associago_auto_20261214_030000_x.db", "y"), 7);
            assertThat(server.children("/dav/Suite/AssociaGo/backups")).hasSize(2);
            assertThat(service.remove().configured()).isFalse();
        }
    }

    @Test
    void aSelfSignedCertificateIsUsedOnlyOncePinned() throws Exception {
        try (FakeWebDavServer server = new FakeWebDavServer(USER, PASSWORD, data)) {
            RemoteStorageService service = service();
            RemoteStorageService.TestResult refused = service.test(settings(server.url(), PASSWORD, null));
            assertThat(refused.error()).isEqualTo("untrustedCertificate");
            assertThat(refused.tlsFingerprint()).isEqualTo(server.fingerprint()).matches("sha256:[0-9a-f]{64}");

            RemoteStorageService.TestResult pinned = service.test(settings(server.url(), PASSWORD, server.fingerprint()));
            assertThat(pinned.error()).isNull();
            assertThat(pinned.writable()).isTrue();

            String other = "sha256:" + "0".repeat(64);
            assertThat(service.test(settings(server.url(), PASSWORD, other)).error()).isEqualTo("certificateChanged");
            assertThatThrownBy(() -> service.test(settings(server.url(), PASSWORD, "md5:abc")))
                    .isInstanceOf(LocalizedException.class).hasMessage("error.remoteStorage.invalidFingerprint");
        }
    }

    @Test
    void aSyncedCloudFolderGetsTheSameLayoutNamesAndRetention() throws Exception {
        Path cloud = Files.createDirectories(data.resolve("Dropbox"));
        RemoteStorageService service = service();
        RemoteStorageService.Settings folder = new RemoteStorageService.Settings(true, "folder", "ignored", "ignored",
                "ignored", cloud.toString(), "Suite", null, true, true);
        RemoteStorageService.TestResult result = service.test(folder);
        assertThat(result.error()).isNull();
        assertThat(result.writable()).isTrue();
        assertThat(cloud.resolve("Suite/AssociaGo")).isDirectory();
        try (var left = Files.list(cloud.resolve("Suite/AssociaGo"))) {
            assertThat(left).isEmpty();
        }
        RemoteStorageService.View view = service.save(folder);
        assertThat(view.provider()).isEqualTo("folder");
        assertThat(view.url()).isEmpty();
        assertThat(view.hasPassword()).isFalse();

        for (int day = 1; day <= 3; day++) {
            service.copyBackup(backup("associago_auto_2026121" + day + "_030000_x.db", "auto " + day), 1);
        }
        Path backups = cloud.resolve("Suite/AssociaGo/backups");
        try (var files = Files.list(backups)) {
            assertThat(files.map(p -> p.getFileName().toString()).sorted()).containsExactly(
                    "associago_auto_20261213_030000_x.db", "associago_auto_20261213_030000_x.db.sha256");
        }
        byte[] pdf = "%PDF-1".getBytes(StandardCharsets.UTF_8);
        when(associations.findById(3L)).thenReturn(Optional.empty());
        service.copyDocument(3L, "elenco.pdf", pdf, sha256(pdf), LocalDateTime.of(2027, 1, 2, 3, 4));
        service.copyDocument(3L, "elenco.pdf", pdf, sha256(pdf), LocalDateTime.of(2027, 1, 2, 3, 4));
        assertThat(cloud.resolve("Suite/AssociaGo/3_association/documents/2027/elenco_2.pdf")).hasBinaryContent(pdf);
        assertThat(Files.readString(cloud.resolve("Suite/AssociaGo/3_association/documents/2027/elenco.pdf.sha256")))
                .isEqualTo(sha256(pdf) + "  elenco.pdf\n");

        RemoteStorageService.Settings missing = new RemoteStorageService.Settings(true, "folder", null, null, null,
                data.resolve("absent").toString(), "Suite", null, true, true);
        assertThat(service.test(missing).error()).isEqualTo("unreachable");
        assertThatThrownBy(() -> service.test(new RemoteStorageService.Settings(true, "folder", null, null, null,
                "relative/path", "Suite", null, true, true)))
                .isInstanceOf(LocalizedException.class).hasMessage("error.remoteStorage.invalidPath");
    }

    @Test
    void syncedFoldersThatExistAreProposed() throws Exception {
        Path home = Files.createDirectories(data.resolve("home"));
        Files.createDirectories(home.resolve("Dropbox"));
        Files.createDirectories(home.resolve("Library/CloudStorage/GoogleDrive-anna/My Drive"));
        Files.createDirectories(home.resolve("Library/Mobile Documents/com~apple~CloudDocs"));
        assertThat(SyncedFolders.find(home, name -> null, "linux", java.util.List.of()))
                .extracting(SyncedFolders.Suggestion::label).containsExactly("Dropbox");
        assertThat(SyncedFolders.find(home, name -> null, "mac os x", java.util.List.of()))
                .extracting(SyncedFolders.Suggestion::label).containsExactly("Dropbox", "iCloud Drive", "Google Drive");
        Path oneDrive = Files.createDirectories(home.resolve("OneDrive - Circolo"));
        assertThat(SyncedFolders.find(home, name -> "OneDrive".equals(name) ? oneDrive.toString() : null, "windows 11",
                java.util.List.of())).extracting(SyncedFolders.Suggestion::path)
                .containsExactly(home.resolve("Dropbox").toString(), oneDrive.toString());
    }

    private Path backup(String name, String content) throws Exception {
        Path folder = Files.createDirectories(data.resolve("backups"));
        return Files.writeString(folder.resolve(name), content);
    }

    private static String sha256(byte[] bytes) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
    }
}
