package com.associago.suite;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.shared.i18n.LocalizedException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpsConfigurator;
import com.sun.net.httpserver.HttpsParameters;
import com.sun.net.httpserver.HttpsServer;
import java.io.File;
import java.io.IOException;
import java.net.ConnectException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import java.security.cert.Certificate;
import java.security.cert.X509Certificate;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLEngine;
import javax.net.ssl.SSLException;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509ExtendedTrustManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The suite on the local network (contract INT2, owner decision of 2026-12-20), against the real second connector on
 * this computer's loopback ({@code associago.suite.lan.loopback-for-tests}, never set in use) and a fake LibrePM that
 * answers with TLS 1.3 and its own self-signed certificate: off by default, only the suite API on that port, TLS 1.2
 * refused, private addresses only, fingerprints pinned both ways, "New certificate" ending the pairings made with it.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "associago.suite.lan.loopback-for-tests=true")
@AutoConfigureMockMvc
class SuiteLanTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    private static final String API = "/api/suite/v1";
    private static final String LOCAL = "/api/v1/suite";
    private static final String PEER_TOKEN = "librepm-lan-token-" + "y".repeat(40);
    private static final String OTHER_FINGERPRINT = "3F1C9A0B7D2E4F6A8B0C1D2E3F405162738495A6B7C8D9E0F1A2B3C4D5E6F708";

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associationService;
    @Autowired private SuiteLan lan;
    @Autowired private SuitePeers peers;
    @Autowired private SuitePeerClient client;
    @Autowired private JdbcTemplate jdbc;
    private final ObjectMapper json = new ObjectMapper();
    private final List<FakeLibrePM> fakes = new ArrayList<>();
    private Long mine;
    private int port;

    @BeforeEach
    void setUp() throws IOException {
        mine = association("Circolo in rete");
        port = freePort();
    }

    @AfterEach
    void tearDown() {
        lan.set(false, null, null, false);
        fakes.forEach(FakeLibrePM::stop);
    }

    @Test
    void offByDefaultTheLanPortDoesNotListenAndTurningItOnNeedsTheWarningRead() throws Exception {
        JsonNode view = json.valueToTree(lan.view());
        assertThat(view.get("enabled").asBoolean()).isFalse();
        assertThat(view.get("listening").asBoolean()).isFalse();
        assertThat(view.get("candidates").toString()).contains("127.0.0.1");
        assertThatThrownBy(() -> new Socket("127.0.0.1", port).close()).isInstanceOf(ConnectException.class);

        send(put(LOCAL + "/lan"), "{\"enabled\":true,\"address\":\"127.0.0.1\",\"port\":" + port + "}")
                .andExpect(status().isBadRequest());
        send(put(LOCAL + "/lan"), "{\"enabled\":true,\"address\":\"8.8.8.8\",\"port\":" + port + ",\"acknowledged\":true}")
                .andExpect(status().isBadRequest());
        JsonNode on = turnOn();
        assertThat(on.get("listening").asBoolean()).isTrue();
        assertThat(on.get("baseUrl").asText()).isEqualTo("https://127.0.0.1:" + port + API);
        assertThat(on.get("fingerprint").asText()).matches("([0-9A-F]{4} ){15}[0-9A-F]{4}");
        assertThat(on.get("expiresSoon").asBoolean()).isFalse();
        new Socket("127.0.0.1", port).close();

        send(put(LOCAL + "/lan"), "{\"enabled\":false}").andExpect(status().isOk());
        assertThatThrownBy(() -> new Socket("127.0.0.1", port).close()).isInstanceOf(ConnectException.class);
    }

    @Test
    void onTheLanPortOnlyTheSuiteApiExistsAndUserHeadersOrSessionsOpenNothing() throws Exception {
        turnOn();
        Map<String, String> user = Map.of("X-User-Id", "1", "X-Association-Id", String.valueOf(mine),
                "X-Session-Token", "session", "Cookie", "JSESSIONID=abc");
        for (String path : List.of("/api/v1/app/info", "/api/v1/members", LOCAL + "/status", LOCAL + "/lan", "/",
                API + "/../../v1/members", "/api/suite/v2/refs")) {
            HttpResponse<String> answer = lanCall("GET", path, user, null);
            assertThat(answer.statusCode()).as(path).isEqualTo(404);
            assertThat(json.readTree(answer.body()).get("code").asText()).as(path).isEqualTo("SUITE_NOT_FOUND");
        }
        HttpResponse<String> noToken = lanCall("GET", API + "/search?q=x", user, null);
        assertThat(noToken.statusCode()).isEqualTo(401);
        assertThat(json.readTree(noToken.body()).get("code").asText()).isEqualTo("SUITE_TOKEN");

        // A pairing made on this computer does not open the local network.
        String local = SuiteCrypto.token();
        peers.insert(mine, "librepm", "LibrePM sul computer", "http://127.0.0.1:1/api/suite/v1", local, PEER_TOKEN, now());
        assertThat(lanCall("GET", API + "/search?q=x", Map.of("Authorization", "Suite " + local), null).statusCode()).isEqualTo(401);

        // No code open: POST /pair does not exist there.
        HttpResponse<String> pair = lanCall("POST", API + "/pair", Map.of(), "{}");
        assertThat(pair.statusCode()).isEqualTo(404);
        assertThat(json.readTree(pair.body()).get("code").asText()).isEqualTo("SUITE_NOT_FOUND");
    }

    @Test
    void tlsBelowOnePointThreeIsRefused() throws Exception {
        turnOn();
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(null, new TrustManager[] {new TrustAny()}, null);
        try (SSLSocket socket = (SSLSocket) context.getSocketFactory().createSocket("127.0.0.1", port)) {
            socket.setEnabledProtocols(new String[] {"TLSv1.2"});
            assertThatThrownBy(socket::startHandshake).isInstanceOf(SSLException.class);
        }
        try (SSLSocket socket = (SSLSocket) context.getSocketFactory().createSocket("127.0.0.1", port)) {
            socket.setEnabledProtocols(new String[] {"TLSv1.3"});
            socket.startHandshake();
            assertThat(socket.getSession().getProtocol()).isEqualTo("TLSv1.3");
            String served = SuiteCertificate.fingerprint(socket.getSession().getPeerCertificates()[0]);
            assertThat(served).isEqualTo(lan.fingerprint());
            X509Certificate certificate = (X509Certificate) socket.getSession().getPeerCertificates()[0];
            assertThat(certificate.getSubjectX500Principal().getName()).startsWith("CN=associago-");
            assertThat(certificate.getPublicKey().getAlgorithm()).isEqualTo("EC");
        }
    }

    @Test
    void librepmTypesTheCodeShownHereOnTheLanAndBothFingerprintsArePinned() throws Exception {
        turnOn();
        JsonNode code = body(send(post(LOCAL + "/pairing-code"), "").andExpect(status().isOk()));
        assertThat(code.get("lanBaseUrl").asText()).isEqualTo("https://127.0.0.1:" + port + API);
        assertThat(SuiteCertificate.normalize(code.get("certFingerprint").asText())).isEqualTo(lan.fingerprint());

        ObjectNode request = (ObjectNode) fixture("suite-pairing-lan.json").get("request").deepCopy();
        request.put("code", code.get("code").asText());
        request.put("suiteBaseUrl", "https://127.0.0.1:47812/api/suite/v1");

        ObjectNode missing = request.deepCopy();
        missing.remove("certFingerprint");
        assertThat(code(lanCall("POST", API + "/pair", Map.of(), missing.toString()))).isEqualTo("SUITE_PAIRING_REQUEST");
        ObjectNode publicAddress = request.deepCopy();
        publicAddress.put("suiteBaseUrl", "https://8.8.8.8:47812/api/suite/v1");
        assertThat(code(lanCall("POST", API + "/pair", Map.of(), publicAddress.toString()))).isEqualTo("SUITE_ADDRESS");
        ObjectNode carrierGrade = request.deepCopy();
        carrierGrade.put("suiteBaseUrl", "https://100.64.0.7:47812/api/suite/v1");
        assertThat(code(lanCall("POST", API + "/pair", Map.of(), carrierGrade.toString()))).isEqualTo("SUITE_ADDRESS");

        HttpResponse<String> paired = lanCall("POST", API + "/pair", Map.of(), request.toString());
        assertThat(paired.statusCode()).isEqualTo(200);
        JsonNode answer = json.readTree(paired.body());
        List<String> names = new ArrayList<>();
        answer.fieldNames().forEachRemaining(names::add);
        List<String> agreed = new ArrayList<>();
        fixture("suite-pairing-lan.json").get("response").fieldNames().forEachRemaining(agreed::add);
        assertThat(names).containsExactlyElementsOf(agreed);
        assertThat(answer.get("certFingerprint").asText()).isEqualTo(lan.fingerprint());

        SuitePeer peer = peers.active(mine).orElseThrow();
        assertThat(peer.lan()).isTrue();
        assertThat(peer.certFingerprint()).isEqualTo(OTHER_FINGERPRINT.replace(" ", ""));
        assertThat(peer.localCertFingerprint()).isEqualTo(lan.fingerprint());
        assertThat(peer.baseUrl()).isEqualTo("https://127.0.0.1:47812/api/suite/v1");
        String inbound = answer.get("token").asText();
        assertThat(lanCall("GET", API + "/search?q=x", Map.of("Authorization", "Suite " + inbound), null).statusCode())
                .isEqualTo(200);
    }

    @Test
    void typingLibrepmsCodeOnTheLanTrustsOnlyTheConfirmedFingerprint() throws Exception {
        turnOn();
        FakeLibrePM librepm = fake();
        JsonNode read = body(send(post(LOCAL + "/lan/fingerprint"), "{\"suiteBaseUrl\":\"" + librepm.baseUrl() + "\"}")
                .andExpect(status().isOk()));
        assertThat(SuiteCertificate.normalize(read.get("certFingerprint").asText())).isEqualTo(librepm.fingerprint);

        String pairWith = "{\"code\":\"ABCDEFGH\",\"suiteBaseUrl\":\"" + librepm.baseUrl() + "\",\"certFingerprint\":\"%s\"}";
        send(post(LOCAL + "/pair-with"), String.format(pairWith, "")).andExpect(status().isBadRequest());
        send(post(LOCAL + "/pair-with"), String.format(pairWith, OTHER_FINGERPRINT)).andExpect(status().isBadRequest());
        assertThat(librepm.pairs.get()).as("nothing sent to a certificate not confirmed").isZero();

        librepm.answerFingerprint = OTHER_FINGERPRINT;
        send(post(LOCAL + "/pair-with"), String.format(pairWith, SuiteCertificate.grouped(librepm.fingerprint).toLowerCase()))
                .andExpect(status().isBadRequest());
        assertThat(peers.active(mine)).isEmpty();

        librepm.answerFingerprint = librepm.fingerprint;
        JsonNode peer = body(send(post(LOCAL + "/pair-with"), String.format(pairWith, read.get("certFingerprint").asText()))
                .andExpect(status().isOk()));
        assertThat(peer.get("lan").asBoolean()).isTrue();
        List<String> sent = new ArrayList<>();
        librepm.lastPair.fieldNames().forEachRemaining(sent::add);
        List<String> agreed = new ArrayList<>();
        fixture("suite-pairing-lan.json").get("request").fieldNames().forEachRemaining(agreed::add);
        assertThat(sent).containsExactlyElementsOf(agreed);
        assertThat(librepm.lastPair.get("suiteBaseUrl").asText()).isEqualTo("https://127.0.0.1:" + port + API);
        assertThat(librepm.lastPair.get("certFingerprint").asText()).isEqualTo(lan.fingerprint());

        // The other app's certificate changes after pairing: the call is refused and the pairing says so.
        FakeLibrePM impostor = fake();
        jdbc.update("UPDATE suite_peers SET base_url = ? WHERE id = ?", impostor.baseUrl(), peer.get("id").asLong());
        send(post(LOCAL + "/peer-types"), "").andExpect(status().isBadRequest());
        assertThat(impostor.calls.get()).as("no request reaches another certificate").isZero();
        assertThat(peers.find(peer.get("id").asLong()).orElseThrow().certChangedAt()).isNotNull();
        JsonNode status = body(mockMvc.perform(get(LOCAL + "/status").header("X-Association-Id", mine)));
        assertThat(status.get("peer").get("certChangedAt").isNull()).isFalse();
    }

    @Test
    void whenTheOtherAppIsTheOneAlreadyPairedTheMessageSaysSo() throws Exception {
        turnOn();
        FakeLibrePM librepm = fake();
        librepm.alreadyPaired = true;
        String pairWith = "{\"code\":\"ABCDEFGH\",\"suiteBaseUrl\":\"" + librepm.baseUrl() + "\",\"certFingerprint\":\""
                + librepm.fingerprint + "\"}";
        JsonNode refused = body(send(post(LOCAL + "/pair-with"), pairWith).andExpect(status().isBadRequest()));
        assertThat(refused.get("code").asText()).isEqualTo("suite.peerAlreadyPaired");
        assertThat(librepm.pairs.get()).isEqualTo(1);
        assertThat(peers.active(mine)).isEmpty();
    }

    @Test
    void aNewCertificateEndsOnlyTheLanPairingsMadeWithTheOldOne() throws Exception {
        turnOn();
        String before = lan.fingerprint();
        Long other = association("Altro circolo");
        Long third = association("Terzo circolo");
        long lanPeer = peers.insert(mine, "librepm", "LibrePM in rete", "https://192.168.1.20:47812/api/suite/v1",
                SuiteCrypto.token(), PEER_TOKEN, now(), OTHER_FINGERPRINT, before);
        long otherInstallation = peers.insert(other, "librepm", "LibrePM di un altro computer", "https://192.168.1.21:47812/api/suite/v1",
                SuiteCrypto.token(), PEER_TOKEN, now(), OTHER_FINGERPRINT, OTHER_FINGERPRINT);
        long local = peers.insert(third, "librepm", "LibrePM sul computer", "http://127.0.0.1:18080/api/suite/v1",
                SuiteCrypto.token(), PEER_TOKEN, now());

        // Pairings made on the local network with this certificate by the other tests end too.
        Integer made = jdbc.queryForObject("SELECT COUNT(*) FROM suite_peers WHERE revoked_at IS NULL AND cert_fingerprint IS NOT NULL"
                + " AND local_cert_fingerprint = ?", Integer.class, before);
        JsonNode view = body(send(post(LOCAL + "/lan/regenerate"), "").andExpect(status().isOk()));
        assertThat(view.get("endedPairings").asInt()).isEqualTo(made).isPositive();
        assertThat(lan.fingerprint()).isNotEqualTo(before);
        assertThat(SuiteCertificate.normalize(view.get("fingerprint").asText())).isEqualTo(lan.fingerprint());
        assertThat(peers.find(lanPeer).orElseThrow().active()).isFalse();
        assertThat(peers.find(otherInstallation).orElseThrow().active()).isTrue();
        assertThat(peers.find(local).orElseThrow().active()).isTrue();
        // The connector already presents the new certificate.
        assertThat(client.fingerprintAt("https://127.0.0.1:" + port + API)).isEqualTo(lan.fingerprint());
    }

    @Test
    void onlyPrivateAddressesAndLocalNamesResolvedAtEveryCall() {
        AtomicInteger lookups = new AtomicInteger();
        Map<String, String> names = new ConcurrentHashMap<>(Map.of("nas.local", "192.168.1.5"));
        SuiteLanAddresses addresses = new SuiteLanAddresses(false, host -> {
            lookups.incrementAndGet();
            String value = names.getOrDefault(host, host);
            if (value.isEmpty()) {
                throw new UnknownHostException(host);
            }
            return new InetAddress[] {InetAddress.getByName(value)};
        });
        for (String ok : List.of("https://10.1.2.3:47812/api/suite/v1", "https://172.16.0.1:47812", "https://172.31.255.1:47812",
                "https://192.168.1.20:47812/api/suite/v1/", "https://169.254.10.1:47812", "https://[fd12::1]:47812",
                "https://[fe80::1]:47812", "https://nas.local:47812/api/suite/v1")) {
            assertThat(addresses.require(ok)).as(ok).endsWith(":47812/api/suite/v1");
        }
        for (String refused : List.of("https://8.8.8.8:47812", "https://172.32.0.1:47812", "https://100.64.0.7:47812",
                "https://127.0.0.1:47812", "https://[2001:db8::1]:47812", "https://[::1]:47812", "http://192.168.1.20:47812",
                "https://192.168.1.20", "https://user@192.168.1.20:47812", "https://192.168.1.20:47812/other",
                "https://example.org:47812", "https://192.168.1.20:47812/api/suite/v1?x=1")) {
            assertThatThrownBy(() -> addresses.require(refused)).as(refused)
                    .isInstanceOf(LocalizedException.class);
        }
        int before = lookups.get();
        addresses.require("https://nas.local:47812");
        assertThat(lookups.get()).isEqualTo(before + 1);
        names.put("nas.local", "8.8.4.4");
        assertThatThrownBy(() -> addresses.require("https://nas.local:47812"))
                .isInstanceOf(LocalizedException.class);
        names.put("nas.local", "");
        assertThatThrownBy(() -> addresses.require("https://nas.local:47812"))
                .isInstanceOf(LocalizedException.class);
        assertThat(SuiteCertificate.normalize("3f1c 9a0b:7d2e" + OTHER_FINGERPRINT.substring(12))).isEqualTo(OTHER_FINGERPRINT);
        assertThat(SuiteCertificate.normalize("3F1C")).isNull();
    }

    // --- helpers ---

    private JsonNode turnOn() throws Exception {
        return body(send(put(LOCAL + "/lan"), "{\"enabled\":true,\"address\":\"127.0.0.1\",\"port\":" + port
                + ",\"acknowledged\":true}").andExpect(status().isOk()));
    }

    private FakeLibrePM fake() throws Exception {
        FakeLibrePM fake = new FakeLibrePM();
        fakes.add(fake);
        return fake;
    }

    private HttpResponse<String> lanCall(String method, String path, Map<String, String> headers, String body) throws Exception {
        SSLContext context = SSLContext.getInstance("TLSv1.3");
        context.init(null, new TrustManager[] {new TrustAny()}, null);
        try (HttpClient http = HttpClient.newBuilder().sslContext(context)
                .sslParameters(new SSLParameters(null, new String[] {"TLSv1.3"})).build()) {
            HttpRequest.Builder request = HttpRequest.newBuilder(URI.create("https://127.0.0.1:" + port + path))
                    .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
            headers.forEach(request::header);
            if (body != null) {
                request.header("Content-Type", "application/json");
            }
            return http.send(request.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
        }
    }

    private String code(HttpResponse<String> answer) throws IOException {
        assertThat(answer.statusCode()).isEqualTo(400);
        return json.readTree(answer.body()).get("code").asText();
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String content) throws Exception {
        return mockMvc.perform(request.header("X-Association-Id", mine).contentType(MediaType.APPLICATION_JSON).content(content));
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private JsonNode fixture(String name) throws IOException {
        try (var in = getClass().getResourceAsStream("/contracts/" + name)) {
            assertThat(in).as(name).isNotNull();
            return json.readTree(in);
        }
    }

    private Long association(String name) {
        Association association = new Association();
        String slug = "suite-lan-" + UUID.randomUUID();
        association.setName(name);
        association.setSlug(slug);
        association.setEmail(slug + "@example.org");
        association.setPassword("secret-password");
        association.setType("APS");
        return associationService.create(association).getId();
    }

    private static LocalDateTime now() {
        return LocalDateTime.now(ZoneOffset.UTC).withNano(0);
    }

    private static int freePort() throws IOException {
        try (ServerSocket socket = new ServerSocket(0, 1, InetAddress.getLoopbackAddress())) {
            return socket.getLocalPort();
        }
    }

    /** Trusts any certificate: the tests read the fingerprint themselves. */
    private static final class TrustAny extends X509ExtendedTrustManager {

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType, Socket socket) {
            // Not a server.
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType, Socket socket) {
            // Any certificate.
        }

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType, SSLEngine engine) {
            // Not a server.
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType, SSLEngine engine) {
            // Any certificate.
        }

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType) {
            // Not a server.
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType) {
            // Any certificate.
        }

        @Override
        public X509Certificate[] getAcceptedIssuers() {
            return new X509Certificate[0];
        }
    }

    /** A LibrePM on the local network: HTTPS with TLS 1.3 and its own self-signed certificate, on 127.0.0.1. */
    private final class FakeLibrePM {
        final HttpsServer server;
        final String fingerprint;
        final AtomicInteger pairs = new AtomicInteger();
        final AtomicInteger calls = new AtomicInteger();
        volatile String answerFingerprint;
        volatile boolean alreadyPaired;
        volatile JsonNode lastPair;

        FakeLibrePM() throws Exception {
            SuiteCertificate.Issued issued = SuiteCertificate.issue("librepm-" + UUID.randomUUID(), Instant.now());
            fingerprint = SuiteCertificate.fingerprint(issued.certificate());
            answerFingerprint = fingerprint;
            KeyStore keys = KeyStore.getInstance("PKCS12");
            keys.load(null, null);
            keys.setKeyEntry("suite", issued.key(), "pw".toCharArray(), new Certificate[] {issued.certificate()});
            KeyManagerFactory managers = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
            managers.init(keys, "pw".toCharArray());
            SSLContext context = SSLContext.getInstance("TLSv1.3");
            context.init(managers.getKeyManagers(), null, null);
            server = HttpsServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
            server.setHttpsConfigurator(new HttpsConfigurator(context) {
                @Override
                public void configure(HttpsParameters params) {
                    SSLParameters parameters = getSSLContext().getDefaultSSLParameters();
                    parameters.setProtocols(new String[] {"TLSv1.3"});
                    params.setSSLParameters(parameters);
                }
            });
            server.createContext(API, this::handle);
            server.start();
        }

        String baseUrl() {
            return "https://127.0.0.1:" + server.getAddress().getPort() + API;
        }

        void stop() {
            server.stop(0);
        }

        private void handle(HttpExchange exchange) throws IOException {
            calls.incrementAndGet();
            String path = exchange.getRequestURI().getPath().substring(API.length());
            byte[] in = exchange.getRequestBody().readAllBytes();
            String reply;
            int answer = 200;
            if ("/pair".equals(path) && alreadyPaired) {
                pairs.incrementAndGet();
                answer = 409;
                reply = "{\"status\":409,\"code\":\"SUITE_ALREADY_PAIRED\",\"message\":\"Already paired\"}";
            } else if ("/pair".equals(path)) {
                pairs.incrementAndGet();
                lastPair = json.readTree(in);
                reply = "{\"schema\":1,\"app\":\"librepm\",\"label\":\"LibrePM in rete\",\"token\":\"" + PEER_TOKEN
                        + "\",\"certFingerprint\":\"" + answerFingerprint + "\"}";
            } else {
                reply = "{\"items\":[],\"next_cursor\":null}";
            }
            byte[] out = reply.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(answer, out.length);
            exchange.getResponseBody().write(out);
            exchange.close();
        }
    }
}
