package com.associago.suite;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.association.repository.AssociationRepository;
import com.associago.membership.UserAssociation;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.security.access.AccessPolicy;
import com.associago.security.account.AccountRole;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.File;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The suite channel with LibrePM (owner decision of 2026-12-17), against a fake LibrePM on 127.0.0.1: pairing both
 * ways, the per-pairing token, the paged export without personal data, idempotent events, delivery with growing
 * waits that ends in "Complete the data", and the adoption wizard that proposes, never merges.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@AutoConfigureMockMvc
class SuiteTests {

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
    private static final String PEER_TOKEN = "librepm-token-" + "x".repeat(40);

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associationService;
    @Autowired private AssociationRepository associations;
    @Autowired private UserRepository users;
    @Autowired private UserAssociationRepository memberships;
    @Autowired private SuitePeers peers;
    @Autowired private SuiteEvents events;
    @Autowired private JdbcTemplate jdbc;
    private final ObjectMapper json = new ObjectMapper();

    private FakeLibrePM librepm;
    private Long mine;

    @BeforeEach
    void setUp() throws IOException {
        librepm = new FakeLibrePM();
        mine = association("Circolo della suite");
    }

    @AfterEach
    void tearDown() {
        librepm.stop();
    }

    @Test
    void librepmTypesTheCodeShownHereAndTheTokenOpensOnlyThisAssociation() throws Exception {
        JsonNode code = body(send(post(LOCAL + "/pairing-code"), mine, "").andExpect(status().isOk()));
        assertThat(code.get("code").asText()).matches("[A-HJ-KMNP-Z2-9]{8}");
        assertThat(code.get("expiresAt").asText()).endsWith("Z");

        String pair = "{\"schema\":1,\"code\":\"" + code.get("code").asText().substring(0, 4) + "-"
                + code.get("code").asText().substring(4).toLowerCase() + "\",\"app\":\"librepm\",\"label\":\"LibrePM di prova\","
                + "\"suiteBaseUrl\":\"" + librepm.baseUrl() + "\",\"token\":\"" + PEER_TOKEN + "\"}";
        JsonNode answer = body(mockMvc.perform(post(API + "/pair").contentType(MediaType.APPLICATION_JSON).content(pair))
                .andExpect(status().isOk()));
        assertThat(answer.get("app").asText()).isEqualTo("associago");
        assertThat(answer.get("label").asText()).isEqualTo("Circolo della suite");
        String token = answer.get("token").asText();
        assertThat(token.length()).isGreaterThanOrEqualTo(32);

        // The code works once.
        JsonNode again = body(mockMvc.perform(post(API + "/pair").contentType(MediaType.APPLICATION_JSON).content(pair))
                .andExpect(status().isBadRequest()));
        assertThat(again.get("code").asText()).isEqualTo("SUITE_PAIRING_CODE");

        // The suite API answers only with the pairing token; the local API stays as it was.
        mockMvc.perform(get(API + "/export/refs")).andExpect(status().isUnauthorized());
        mockMvc.perform(get(API + "/export/refs").header("Authorization", "Suite wrong-" + token)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(API + "/export/refs").header("Authorization", "Suite " + token)).andExpect(status().isOk());

        JsonNode state = body(send(get(LOCAL + "/status"), mine, "").andExpect(status().isOk()));
        assertThat(state.get("peer").get("label").asText()).isEqualTo("LibrePM di prova");
        assertThat(state.get("peer").get("app").asText()).isEqualTo("librepm");
        // A second pairing code is refused while paired.
        send(post(LOCAL + "/pairing-code"), mine, "").andExpect(status().isBadRequest());

        long peerId = state.get("peer").get("id").asLong();
        send(delete(LOCAL + "/peers/" + peerId), mine, "").andExpect(status().isNoContent());
        assertThat(librepm.calls).contains("DELETE /pair Suite " + PEER_TOKEN);
        mockMvc.perform(get(API + "/export/refs").header("Authorization", "Suite " + token)).andExpect(status().isUnauthorized());
        JsonNode after = body(send(get(LOCAL + "/status"), mine, "").andExpect(status().isOk()));
        assertThat(after.path("peer").isNull() || after.path("peer").isMissingNode()).isTrue();
        assertThat(after.get("history").size()).isEqualTo(1);
    }

    @Test
    void thisSideTypesTheCodeShownByLibrepm() throws Exception {
        librepm.expectedCode = "ABCDEFGH";
        JsonNode wrong = body(send(post(LOCAL + "/pair-with"), mine,
                "{\"code\":\"ZZZZ-ZZZZ\",\"suiteBaseUrl\":\"" + librepm.baseUrl() + "\"}").andExpect(status().isBadRequest()));
        assertThat(wrong.toString()).doesNotContain("Exception");

        send(post(LOCAL + "/pair-with"), mine, "{\"code\":\"abcd efgh\",\"suiteBaseUrl\":\"http://192.168.1.20:8080/api/suite/v1\"}")
                .andExpect(status().isBadRequest());

        JsonNode peer = body(send(post(LOCAL + "/pair-with"), mine,
                "{\"code\":\"abcd efgh\",\"suiteBaseUrl\":\"" + librepm.baseUrl() + "\"}").andExpect(status().isOk()));
        assertThat(peer.get("app").asText()).isEqualTo("librepm");
        assertThat(peer.get("label").asText()).isEqualTo("LibrePM finto");

        JsonNode request = librepm.lastPair;
        assertThat(request.get("schema").asInt()).isEqualTo(1);
        assertThat(request.get("app").asText()).isEqualTo("associago");
        assertThat(request.get("code").asText()).isEqualTo("ABCDEFGH");
        assertThat(request.get("suiteBaseUrl").asText()).matches("http://127\\.0\\.0\\.1:[0-9]+/api/suite/v1");
        // The token LibrePM received opens this side's suite API.
        mockMvc.perform(get(API + "/refs/member/0").header("Authorization", "Suite " + request.get("token").asText()))
                .andExpect(status().isNotFound());
        send(post(LOCAL + "/pair-with"), mine, "{\"code\":\"ABCDEFGH\",\"suiteBaseUrl\":\"" + librepm.baseUrl() + "\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void theExportPagesWithAKeysetCursorAndCarriesNoPersonalData() throws Exception {
        for (String name : List.of("Rossi", "Bianchi", "Verdi")) {
            member(person(name, "Anna"), mine);
        }
        Long other = association("Ente vicino");
        member(person("Neri", "Ugo"), other);
        String token = pairedPeer(mine);

        List<JsonNode> items = new ArrayList<>();
        String cursor = null;
        int pages = 0;
        do {
            String url = API + "/export/refs?types=member&limit=2" + (cursor == null ? "" : "&cursor=" + cursor);
            String raw = mockMvc.perform(get(url).header("Authorization", "Suite " + token)).andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            assertThat(raw).doesNotContain("@example.org").doesNotContain("taxCode").doesNotContain("tax_code")
                    .doesNotContain("birth");
            JsonNode page = json.readTree(raw);
            page.get("items").forEach(items::add);
            assertThat(page.get("items").size()).isLessThanOrEqualTo(2);
            cursor = page.path("next_cursor").isTextual() ? page.path("next_cursor").asText() : null;
            pages++;
        } while (cursor != null && pages < 10);

        assertThat(pages).isEqualTo(2);
        Set<String> ids = new HashSet<>();
        items.forEach(item -> ids.add(item.get("id").asText()));
        assertThat(ids).hasSize(3);
        assertThat(items).allSatisfy(item -> {
            assertThat(item.get("type").asText()).isEqualTo("member");
            assertThat(item.get("label").asText()).doesNotContain("Neri");
            List<String> names = new ArrayList<>();
            item.fieldNames().forEachRemaining(names::add);
            assertThat(names).isSubsetOf("type", "id", "code", "label", "state", "updated_at").contains("type", "id", "label");
        });

        JsonNode one = body(mockMvc.perform(get(API + "/refs/member/" + items.get(0).get("id").asText())
                .header("Authorization", "Suite " + token)).andExpect(status().isOk()));
        assertThat(one.get("schema").asInt()).isEqualTo(1);
        assertThat(one.get("app").asText()).isEqualTo("associago");
        assertThat(one.get("url").asText()).startsWith("associago://");
        mockMvc.perform(get(API + "/refs/unknown/1").header("Authorization", "Suite " + token)).andExpect(status().isNotFound());
        mockMvc.perform(get(API + "/agenda?from=2026-01-01&to=2026-01-31").header("Authorization", "Suite " + token))
                .andExpect(status().isOk());
        mockMvc.perform(get(API + "/agenda?from=2020-01-01&to=2026-01-31").header("Authorization", "Suite " + token))
                .andExpect(status().isBadRequest());
    }

    @Test
    void eventsFromLibrepmAreAppliedOnceAndForeignKeysAreRefused() throws Exception {
        String token = pairedPeer(mine);
        String event = "{\"schema\":1,\"event_key\":\"librepm:project.created:12:1\",\"type\":\"project.created\","
                + "\"occurred_at\":\"2026-12-17T10:00:00Z\",\"payload\":{\"refs\":[{\"schema\":1,\"app\":\"librepm\","
                + "\"type\":\"project\",\"id\":\"12\",\"code\":\"P-12\",\"label\":\"Festa d'estate\",\"state\":\"active\"}]}}";
        assertThat(body(sendPeer(post(API + "/events"), token, event).andExpect(status().isOk())).get("outcome").asText())
                .isEqualTo("APPLIED");
        assertThat(body(sendPeer(post(API + "/events"), token, event).andExpect(status().isOk())).get("outcome").asText())
                .isEqualTo("DUPLICATE");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM suite_links WHERE association_id = ? AND peer_ref = '12'"
                + " AND label = 'Festa d''estate'", Integer.class, mine)).isEqualTo(1);

        String other = "{\"schema\":1,\"event_key\":\"librepm:task.moved:3:2\",\"type\":\"task.moved\",\"payload\":{}}";
        assertThat(body(sendPeer(post(API + "/events"), token, other).andExpect(status().isOk())).get("outcome").asText())
                .isEqualTo("IGNORED");
        String foreign = "{\"schema\":1,\"event_key\":\"associago:project.created:1:1\",\"type\":\"project.created\",\"payload\":{}}";
        sendPeer(post(API + "/events"), token, foreign).andExpect(status().isBadRequest());
    }

    @Test
    void deliveryWaitsLongerEachTimeAndEndsInCompleteTheData() throws Exception {
        pairedPeer(mine);
        librepm.eventStatus = 503;
        long entity = System.nanoTime();
        assertThat(events.publish(mine, "member.joined", entity, 1, Map.of("ref", Map.of("type", "member", "id", "1")))).isTrue();
        assertThat(events.publish(mine, "member.joined", entity, 1, Map.of())).isFalse();

        LocalDateTime before = LocalDateTime.now(ZoneOffset.UTC).withNano(0);
        events.deliverDue();
        Map<String, Object> row = outbox(entity);
        assertThat(((Number) row.get("attempts")).intValue()).isEqualTo(1);
        assertThat(row.get("delivered_at")).isNull();
        assertThat(time(row.get("next_attempt_at"))).isAfterOrEqualTo(before.plusSeconds(59));

        jdbc.update("UPDATE suite_outbox SET attempts = ?, next_attempt_at = ? WHERE id = ?", SuiteEvents.MAX_ATTEMPTS - 1,
                java.sql.Timestamp.valueOf(before.minusMinutes(1)), row.get("id"));
        events.deliverDue();
        Map<String, Object> review = jdbc.queryForMap("SELECT id, status FROM data_review_items WHERE kind = 'SUITE_EVENT_FAILED'"
                + " AND entity_id = ?", row.get("id"));
        assertThat(review.get("status")).isEqualTo("OPEN");

        librepm.eventStatus = 200;
        send(post("/api/v1/data-review/" + review.get("id") + "/resolve"), mine, "{\"action\":\"RETRY\"}").andExpect(status().isOk());
        events.deliverDue();
        assertThat(outbox(entity).get("delivered_at")).isNotNull();
        assertThat(librepm.events).anySatisfy(sent -> assertThat(sent.get("event_key").asText())
                .isEqualTo("associago:member.joined:" + entity + ":1"));
    }

    @Test
    void theAdoptionWizardProposesEveryRecordAndMergesNothing() throws Exception {
        User mario = person("Rossi", "Mario");
        member(mario, mine);
        pairedPeer(mine);
        librepm.exportPages = List.of(
                List.of(ref("stakeholder", "s1", "Mario Rossi"), ref("stakeholder", "s2", "Ente Sconosciuto")),
                List.of(ref("sponsor", "x9", "Bianchi Anna")));

        long people = users.count();
        JsonNode types = body(send(post(LOCAL + "/peer-types"), mine, "").andExpect(status().isOk()));
        assertThat(types.toString()).contains("\"type\":\"stakeholder\"").contains("\"type\":\"sponsor\"");
        assertThat(librepm.calls).contains("GET /export/refs Suite " + PEER_TOKEN);

        send(post(LOCAL + "/proposals"), mine, "{\"types\":[]}").andExpect(status().isBadRequest());
        JsonNode proposed = body(send(post(LOCAL + "/proposals"), mine, "{\"types\":[\"stakeholder\"]}").andExpect(status().isOk()));
        assertThat(proposed.get("proposals").asInt()).isEqualTo(2);
        assertThat(proposed.get("matched").asInt()).isEqualTo(1);
        assertThat(body(send(post(LOCAL + "/proposals"), mine, "{\"types\":[\"stakeholder\"]}")).get("proposals").asInt()).isZero();
        assertThat(users.count()).isEqualTo(people);

        Map<String, Object> item = jdbc.queryForMap("SELECT d.id, d.related_id, l.id AS link FROM data_review_items d"
                + " JOIN suite_links l ON l.id = d.entity_id WHERE d.kind = 'SUITE_LINK_PROPOSAL' AND l.peer_ref = 's1'"
                + " AND l.association_id = ?", mine);
        assertThat(((Number) item.get("related_id")).longValue()).isEqualTo(mario.getId());
        send(post("/api/v1/data-review/" + item.get("id") + "/resolve"), mine, "{\"action\":\"LINK\"}").andExpect(status().isOk());
        assertThat(jdbc.queryForObject("SELECT local_id FROM suite_links WHERE id = ?", Long.class, item.get("link")))
                .isEqualTo(mario.getId());

        Map<String, Object> unknown = jdbc.queryForMap("SELECT d.id FROM data_review_items d JOIN suite_links l ON l.id = d.entity_id"
                + " WHERE l.peer_ref = 's2' AND l.association_id = ?", mine);
        send(post("/api/v1/data-review/" + unknown.get("id") + "/resolve"), mine, "{\"action\":\"REFERENCE\"}").andExpect(status().isOk());
    }

    @Test
    void theContractFixturesSharedWithLibrepmMatchThisSide() throws Exception {
        JsonNode ref = fixture("suite-ref.json");
        JsonNode mineRef = json.valueToTree(SuiteRefs.json(new SuiteRefs.Ref("event", "42", null, "Cena sociale", "PLANNED",
                LocalDateTime.of(2026, 12, 2, 18, 30))));
        assertThat(mineRef).isEqualTo(ref);

        JsonNode page = fixture("suite-export-page.json");
        page.get("items").forEach(item -> {
            List<String> names = new ArrayList<>();
            item.fieldNames().forEachRemaining(names::add);
            assertThat(names).containsExactly("type", "id", "code", "label", "state", "updated_at");
        });

        librepm.expectedCode = "ABCDEFGH";
        send(post(LOCAL + "/pair-with"), mine, "{\"code\":\"ABCDEFGH\",\"suiteBaseUrl\":\"" + librepm.baseUrl() + "\"}")
                .andExpect(status().isOk());
        List<String> sent = new ArrayList<>();
        librepm.lastPair.fieldNames().forEachRemaining(sent::add);
        List<String> agreed = new ArrayList<>();
        fixture("suite-pairing.json").get("request").fieldNames().forEachRemaining(agreed::add);
        assertThat(sent).containsExactlyElementsOf(agreed);

        Long other = association("Ente con evento");
        String inbound = pairedPeer(other);
        assertThat(body(sendPeer(post(API + "/events"), inbound, fixture("suite-event-project-created.json").toString())
                .andExpect(status().isOk())).get("outcome").asText()).isEqualTo("APPLIED");
    }

    private JsonNode fixture(String name) throws IOException {
        try (var in = getClass().getResourceAsStream("/contracts/" + name)) {
            assertThat(in).as(name).isNotNull();
            return json.readTree(in);
        }
    }

    @Test
    void theSuiteApiBelongsToThePairedAppAndSettingsToAdministrators() {
        assertThat(AccessPolicy.areaOf("/suite/v1/export/refs", "GET")).contains(AccessPolicy.Area.PEER);
        assertThat(AccessPolicy.areaOf("/suite/v1/pair", "POST")).contains(AccessPolicy.Area.PEER);
        assertThat(AccessPolicy.areaOf("/suite/status", "GET")).contains(AccessPolicy.Area.SYSTEM);
        assertThat(AccessPolicy.areaOf("/suite/proposals", "POST")).contains(AccessPolicy.Area.SYSTEM);
        assertThat(AccessPolicy.Area.PEER.allows(AccountRole.ADMIN, false)).isFalse();
        assertThat(AccessPolicy.Area.SYSTEM.allows(AccountRole.PRESIDENT, true)).isFalse();
        assertThat(SuiteAdoption.normalize("  Rossì, MARIO ")).isEqualTo("rossi mario");
    }

    @Test
    @DirtiesContext(methodMode = DirtiesContext.MethodMode.AFTER_METHOD)
    void tooManyWrongCodesLockPairingForAWhile() throws Exception {
        JsonNode code = body(send(post(LOCAL + "/pairing-code"), mine, "").andExpect(status().isOk()));
        String wrong = "{\"schema\":1,\"code\":\"%s\",\"app\":\"librepm\",\"label\":\"x\",\"suiteBaseUrl\":\"" + librepm.baseUrl()
                + "\",\"token\":\"" + PEER_TOKEN + "\"}";
        // Wrong codes from earlier tests in this context may already count: at most MAX_FAILURES are needed.
        for (int i = 0; i < SuitePairingService.MAX_FAILURES; i++) {
            int answer = mockMvc.perform(post(API + "/pair").contentType(MediaType.APPLICATION_JSON)
                    .content(String.format(wrong, "WRONGCD" + i))).andReturn().getResponse().getStatus();
            assertThat(answer).isIn(400, 429);
        }
        // Locked: even the right code is refused now.
        JsonNode locked = body(mockMvc.perform(post(API + "/pair").contentType(MediaType.APPLICATION_JSON)
                .content(String.format(wrong, code.get("code").asText()))).andExpect(status().isTooManyRequests()));
        assertThat(locked.get("code").asText()).isEqualTo("SUITE_PAIRING_LOCKED");
    }

    // --- helpers ---

    private String pairedPeer(Long association) {
        String inbound = SuiteCrypto.token();
        peers.insert(association, "librepm", "LibrePM finto", librepm.baseUrl(), inbound, PEER_TOKEN,
                LocalDateTime.now(ZoneOffset.UTC).withNano(0));
        return inbound;
    }

    private Map<String, Object> outbox(long entity) {
        return jdbc.queryForMap("SELECT id, attempts, next_attempt_at, delivered_at FROM suite_outbox WHERE event_key = ?",
                "associago:member.joined:" + entity + ":1");
    }

    private static LocalDateTime time(Object value) {
        if (value instanceof java.sql.Timestamp stamp) {
            return stamp.toLocalDateTime();
        }
        if (value instanceof LocalDateTime local) {
            return local;
        }
        if (value instanceof Number millis) {
            return new java.sql.Timestamp(millis.longValue()).toLocalDateTime();
        }
        return LocalDateTime.parse(String.valueOf(value).replace(' ', 'T').replaceAll("\\.\\d+$", ""));
    }

    private ObjectNode ref(String type, String id, String label) {
        ObjectNode node = json.createObjectNode();
        node.put("type", type);
        node.put("id", id);
        node.put("code", id.toUpperCase());
        node.put("label", label);
        node.put("state", "active");
        node.put("updated_at", "2026-12-01T10:00:00Z");
        return node;
    }

    private User person(String lastName, String firstName) {
        User user = new User();
        user.setLastName(lastName);
        user.setFirstName(firstName);
        user.setTaxCode(("S" + UUID.randomUUID().toString().replace("-", "")).substring(0, 16).toUpperCase());
        user.setEmail(lastName.toLowerCase() + "-" + UUID.randomUUID() + "@example.org");
        user.setBirthDate(LocalDate.of(1980, 5, 4));
        return users.save(user);
    }

    private void member(User user, Long associationId) {
        UserAssociation membership = new UserAssociation();
        membership.setUser(user);
        membership.setAssociation(associations.findById(associationId).orElseThrow());
        membership.setJoinDate(LocalDate.of(2020, 1, 1));
        membership.setStatus("ACTIVE");
        memberships.save(membership);
    }

    private ResultActions send(MockHttpServletRequestBuilder request, Long association, String content) throws Exception {
        return mockMvc.perform(request.header("X-Association-Id", association)
                .contentType(MediaType.APPLICATION_JSON).content(content));
    }

    private ResultActions sendPeer(MockHttpServletRequestBuilder request, String token, String content) throws Exception {
        return mockMvc.perform(request.header("Authorization", "Suite " + token)
                .contentType(MediaType.APPLICATION_JSON).content(content));
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private Long association(String name) {
        Association association = new Association();
        String slug = "suite-" + UUID.randomUUID();
        association.setName(name);
        association.setSlug(slug);
        association.setEmail(slug + "@example.org");
        association.setPassword("secret-password");
        association.setType("APS");
        return associationService.create(association).getId();
    }

    /** A LibrePM that answers on 127.0.0.1 with the suite contract, recording what it receives. */
    private final class FakeLibrePM {
        final HttpServer server;
        final List<String> calls = new CopyOnWriteArrayList<>();
        final List<JsonNode> events = new CopyOnWriteArrayList<>();
        volatile String expectedCode = "ABCDEFGH";
        volatile JsonNode lastPair;
        volatile int eventStatus = 200;
        volatile List<List<ObjectNode>> exportPages = List.of(List.of());

        FakeLibrePM() throws IOException {
            server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
            server.createContext(API, this::handle);
            server.start();
        }

        String baseUrl() {
            return "http://127.0.0.1:" + server.getAddress().getPort() + API;
        }

        void stop() {
            server.stop(0);
        }

        private void handle(HttpExchange exchange) throws IOException {
            String path = exchange.getRequestURI().getPath().substring(API.length());
            String auth = exchange.getRequestHeaders().getFirst("Authorization");
            calls.add(exchange.getRequestMethod() + " " + path + (auth == null ? "" : " " + auth));
            byte[] in = exchange.getRequestBody().readAllBytes();
            try {
                if ("POST".equals(exchange.getRequestMethod()) && "/pair".equals(path)) {
                    lastPair = json.readTree(in);
                    if (!expectedCode.equals(lastPair.path("code").asText())) {
                        reply(exchange, 400, "{\"code\":\"SUITE_PAIRING_CODE\",\"message\":\"wrong\"}");
                        return;
                    }
                    reply(exchange, 200, "{\"schema\":1,\"app\":\"librepm\",\"label\":\"LibrePM finto\",\"token\":\"" + PEER_TOKEN + "\"}");
                } else if (!("Suite " + PEER_TOKEN).equals(auth)) {
                    reply(exchange, 401, "{\"code\":\"SUITE_TOKEN\"}");
                } else if ("DELETE".equals(exchange.getRequestMethod())) {
                    reply(exchange, 204, null);
                } else if ("/events".equals(path)) {
                    events.add(json.readTree(in));
                    reply(exchange, eventStatus, eventStatus == 200 ? "{\"outcome\":\"APPLIED\"}" : "{\"code\":\"BUSY\"}");
                } else if ("/export/refs".equals(path)) {
                    String query = exchange.getRequestURI().getQuery();
                    int page = query != null && query.contains("cursor=p") ? Integer.parseInt(query.replaceAll(".*cursor=p(\\d+).*", "$1")) : 0;
                    ObjectNode body = json.createObjectNode();
                    ArrayNode items = body.putArray("items");
                    exportPages.get(page).forEach(items::add);
                    if (page + 1 < exportPages.size()) {
                        body.put("next_cursor", "p" + (page + 1));
                    } else {
                        body.putNull("next_cursor");
                    }
                    reply(exchange, 200, body.toString());
                } else {
                    reply(exchange, 404, "{}");
                }
            } catch (RuntimeException e) {
                reply(exchange, 500, "{}");
            }
        }

        private void reply(HttpExchange exchange, int status, String body) throws IOException {
            byte[] out = body == null ? new byte[0] : body.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(status, body == null ? -1 : out.length);
            if (body != null) {
                exchange.getResponseBody().write(out);
            }
            exchange.close();
        }
    }
}
