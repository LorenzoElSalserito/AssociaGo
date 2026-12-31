package com.associago.assistant;

import com.associago.assistant.AssistantFixture.Person;
import com.associago.association.AssociationService;
import com.associago.compliance.AuditEntry;
import com.associago.compliance.AuditLogRepository;
import com.associago.security.account.AccountRole;
import com.associago.security.account.AccountSessions;
import com.associago.security.account.AppAccountRepository;
import com.associago.shared.tenant.AssociationScope;
import com.fasterxml.jackson.databind.JsonNode;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import static com.associago.assistant.AssistantFixture.EVERY_READ;
import static com.associago.assistant.AssistantFixture.LOCAL;
import static com.associago.assistant.AssistantFixture.PASSWORD;
import static com.associago.assistant.AssistantFixture.read;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** ADR-020: who opens the local API of the AI assistants, with which token, for which association and how long. */
class AssistantAccessTests extends AssistantTestData {

    private static final List<String> READS = List.of("/association", "/activities", "/events", "/deadlines", "/assemblies",
            "/finance/summary", "/finance/budget", "/members/stats");

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associations;
    @Autowired private AppAccountRepository accounts;
    @Autowired private AccountSessions sessions;
    @Autowired private PasswordEncoder encoder;
    @Autowired private AuditLogRepository audit;
    @Autowired private JdbcTemplate jdbc;
    private AssistantFixture app;

    @BeforeEach
    void prepare() {
        app = new AssistantFixture(mockMvc, associations, accounts, sessions, encoder);
    }

    @Test
    void offUntilAnAdministratorTurnsItOn() throws Exception {
        long id = app.association("Circolo Spento");
        Person admin = app.person(id, AccountRole.ADMIN);
        Person president = app.person(id, AccountRole.PRESIDENT);
        app.as(admin, get("/api/v1/assistants"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false))
                .andExpect(jsonPath("$.peopleAllowed").value(false))
                .andExpect(jsonPath("$.canManage").value(true))
                .andExpect(jsonPath("$.tokens").isEmpty());
        app.create(admin, 30, EVERY_READ).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("assistant.off"));
        app.settings(president, true, false).andExpect(status().isForbidden());

        app.settings(admin, true, false).andExpect(status().isOk()).andExpect(jsonPath("$.enabled").value(true));
        app.as(president, get("/api/v1/assistants"), null).andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.canManage").value(false));
        String token = app.token(president, EVERY_READ);
        app.local(token, "/session").andExpect(status().isOk()).andExpect(jsonPath("$.association").value("Circolo Spento"));

        // Off again: from the next request on the local API does not exist, and the consent has to be given anew.
        app.settings(admin, true, true).andExpect(jsonPath("$.peopleAllowed").value(true));
        app.settings(admin, false, true).andExpect(jsonPath("$.peopleAllowed").value(false));
        for (String path : READS) {
            app.local(token, path).andExpect(status().isNotFound());
        }
        app.settings(admin, true, false).andExpect(status().isOk());
        app.local(token, "/session").andExpect(status().isOk());
        assertThat(actions(id)).containsExactly("AI_SETTINGS", "AI_TOKEN_CREATED", "AI_SETTINGS", "AI_SETTINGS", "AI_SETTINGS");
    }

    @Test
    void onlyThePersonalTokenOpensTheLocalApi() throws Exception {
        long id = app.association("Circolo del Gettone");
        Person admin = app.person(id, AccountRole.ADMIN);
        app.settings(admin, true, false);
        JsonNode created = read(app.create(admin, 7, EVERY_READ).andExpect(status().isCreated()));
        String token = created.path("token").asText();
        long tokenId = created.path("details").path("id").asLong();
        assertThat(token).startsWith("ago_").hasSize(47);

        // The app's own session and per-launch token, which MockMvc sends, are not enough.
        mockMvc.perform(get(LOCAL + "/session").header(AccountSessions.HEADER, admin.session())).andExpect(status().isUnauthorized());
        app.local("ago_unknown", "/session").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("assistant.tokenRefused"));
        app.local(token, "/session").andExpect(status().isOk());
        // Nor does the personal token open the app's API.
        mockMvc.perform(get("/api/v1/members").header(AccountSessions.HEADER, token)).andExpect(status().isUnauthorized());
        // Only this computer.
        mockMvc.perform(get(LOCAL + "/session").header("Authorization", "Bearer " + token).with(request -> {
            request.setRemoteAddr("192.168.1.20");
            return request;
        })).andExpect(status().isNotFound());

        // The database keeps the hash and the last characters.
        Map<String, Object> row = jdbc.queryForMap("SELECT * FROM personal_access_tokens WHERE id = ?", tokenId);
        assertThat(row.values()).noneMatch(value -> String.valueOf(value).contains(token));
        assertThat(row.get("token_hint")).isEqualTo(token.substring(43));
        assertThat(row.get("last_used_at")).isNotNull();
        app.as(admin, get("/api/v1/assistants"), null).andExpect(jsonPath("$.tokens[0].hint").value(token.substring(43)))
                .andExpect(jsonPath("$.tokens[0].token").doesNotExist());

        // Another account neither sees it nor revokes it.
        Person other = app.person(id, AccountRole.ADMIN);
        app.as(other, get("/api/v1/assistants"), null).andExpect(jsonPath("$.tokens").isEmpty());
        app.as(other, delete("/api/v1/assistants/tokens/" + tokenId), null).andExpect(status().isNotFound());
        app.local(token, "/session").andExpect(status().isOk());
        app.as(admin, delete("/api/v1/assistants/tokens/" + tokenId), null).andExpect(status().isNoContent());
        app.local(token, "/session").andExpect(status().isUnauthorized());

        String expired = app.token(admin, EVERY_READ);
        jdbc.update("UPDATE personal_access_tokens SET expires_at = ? WHERE account_id = ?",
                Timestamp.valueOf(LocalDateTime.now(ZoneOffset.UTC).minusSeconds(5)), admin.account().getId());
        app.local(expired, "/session").andExpect(status().isUnauthorized());
        assertThat(actions(id)).containsExactly("AI_SETTINGS", "AI_TOKEN_CREATED", "AI_TOKEN_REVOKED", "AI_TOKEN_CREATED");
    }

    @Test
    void aTokenIsCreatedOnlyWithinItsLimits() throws Exception {
        long id = app.association("Circolo dei Limiti");
        Person admin = app.person(id, AccountRole.ADMIN);
        Person reader = app.person(id, AccountRole.READ_ONLY);
        app.settings(admin, true, false);
        app.create(admin, 31, EVERY_READ).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("assistant.durationInvalid"));
        app.create(admin, 30, List.of()).andExpect(status().isBadRequest());
        app.create(admin, 30, List.of("everything")).andExpect(status().isBadRequest());
        app.create(admin, 30, List.of("people:read")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("assistant.scopeNotAllowed"));
        app.create(reader, 30, List.of("activities:write")).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("assistant.scopeNotAllowed"));
        app.as(admin, post("/api/v1/assistants/tokens"), Map.of("name", " ", "scopes", EVERY_READ, "days", 30))
                .andExpect(status().isBadRequest());
        for (int i = 0; i < AssistantAccess.MAX_TOKENS; i++) {
            app.create(admin, 365, EVERY_READ).andExpect(status().isCreated());
        }
        app.create(admin, 365, EVERY_READ).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("assistant.tooManyTokens"));
    }

    @Test
    void everyRoleGetsWhatItMayDoNow() throws Exception {
        long id = app.association("Circolo dei Permessi");
        Person admin = app.person(id, AccountRole.ADMIN);
        app.settings(admin, true, true);
        for (AccountRole role : AccountRole.values()) {
            Person person = app.person(id, role);
            JsonNode scopes = read(app.as(person, get("/api/v1/assistants"), null)).path("scopes");
            List<String> values = new java.util.ArrayList<>();
            scopes.forEach(scope -> values.add(scope.asText()));
            assertThat(values).as(role + " reads").contains("association:read");
            assertThat(values.stream().anyMatch(scope -> scope.endsWith(":write"))).as(role + " writes")
                    .isEqualTo(!role.readOnly() && role != AccountRole.TREASURER);
            String token = app.token(person, values);
            assertThat(read(app.local(token, "/session")).path("scopes")).isEqualTo(scopes);
        }

        Person secretary = app.person(id, AccountRole.SECRETARY);
        String token = app.token(secretary, List.of("activities:read", "activities:write", "people:read"));
        Map<String, Object> event = Map.of("name", "Festa", "start", "2027-05-01T10:00:00");
        app.local(token, "/events", event).andExpect(status().isCreated());
        app.local(token, "/finance/summary").andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("assistant.scopeMissing"));
        // A reduced role, a withdrawn consent and a disabled account count from the next request.
        app.settings(admin, true, false);
        assertThat(read(app.local(token, "/session")).path("scopes").toString()).doesNotContain("people:read");
        app.as(admin, put("/api/v1/accounts/" + secretary.account().getId()), Map.of("role", "READ_ONLY")).andExpect(status().isOk());
        app.local(token, "/events", event).andExpect(status().isForbidden());
        app.local(token, "/events").andExpect(status().isOk());
        app.as(admin, put("/api/v1/accounts/" + secretary.account().getId()), Map.of("active", false)).andExpect(status().isOk());
        app.local(token, "/events").andExpect(status().isUnauthorized());
        // Enabled again, the old token stays revoked.
        app.as(admin, put("/api/v1/accounts/" + secretary.account().getId()), Map.of("active", true)).andExpect(status().isOk());
        app.local(token, "/events").andExpect(status().isUnauthorized());
        assertThat(actions(id)).contains("AI_DENIED").filteredOn("AI_WRITE"::equals).hasSize(1);
    }

    @Test
    void aNewPasswordEndsTheTokens() throws Exception {
        long id = app.association("Circolo delle Chiavi");
        Person admin = app.person(id, AccountRole.ADMIN);
        Person president = app.person(id, AccountRole.PRESIDENT);
        app.settings(admin, true, false);

        String own = app.token(president, EVERY_READ);
        app.as(president, post("/api/v1/auth/change-password"), Map.of("currentPassword", PASSWORD, "newPassword", "Another-Horse-43"))
                .andExpect(status().isOk());
        app.local(own, "/session").andExpect(status().isUnauthorized());

        String reset = app.token(president, EVERY_READ);
        app.as(admin, post("/api/v1/accounts/" + president.account().getId() + "/password"), Map.of("password", "Third-Horse-44"))
                .andExpect(status().isOk());
        app.local(reset, "/session").andExpect(status().isUnauthorized());

        String recovered = app.token(admin, EVERY_READ);
        app.as(admin, post("/api/auth/recovery/reset-password"), Map.of("associationId", id, "fiscalCode", "12345678901",
                "username", admin.account().getUsername(), "newPassword", "Fourth-Horse-45")).andExpect(status().isOk());
        app.local(recovered, "/session").andExpect(status().isUnauthorized());
    }

    @Test
    void aTokenOpensOneAssociationOnly() throws Exception {
        long mine = app.association("Circolo Mio");
        long other = app.association("Circolo Altrui");
        Person admin = app.person(mine, AccountRole.ADMIN);
        Person stranger = app.person(other, AccountRole.ADMIN);
        app.settings(admin, true, false);
        app.settings(stranger, true, false);
        String token = app.token(admin, List.of("association:read", "activities:read", "governance:read", "finance:read",
                "members:read", "activities:write", "governance:write"));
        String foreign = app.token(stranger, List.of("activities:write", "governance:write"));
        app.local(foreign, "/events", Map.of("name", "Festa altrui", "start", "2027-05-01T10:00:00")).andExpect(status().isCreated());
        app.local(foreign, "/deadlines", Map.of("title", "Scadenza altrui", "dueDate", "2027-05-01")).andExpect(status().isCreated());
        for (String path : READS) {
            mockMvc.perform(get(LOCAL + path).header("Authorization", "Bearer " + token).header(AssociationScope.HEADER, other))
                    .andExpect(status().isNotFound());
            String body = app.local(token, path).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
            assertThat(body).as(path).doesNotContainIgnoringCase("altru");
        }
        for (String path : List.of("/events", "/deadlines", "/communications")) {
            mockMvc.perform(post(LOCAL + path).header("Authorization", "Bearer " + token).header(AssociationScope.HEADER, other))
                    .andExpect(status().isNotFound());
        }
        // Its own number in the header changes nothing; an archived association closes.
        mockMvc.perform(get(LOCAL + "/session").header("Authorization", "Bearer " + token).header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk());
        jdbc.update("UPDATE associations SET archived_at = ? WHERE id = ?", Timestamp.valueOf(LocalDateTime.now()), mine);
        app.local(token, "/session").andExpect(status().isUnauthorized());
    }

    @Test
    void tooManyRequestsWait() throws Exception {
        long id = app.association("Circolo di Fretta");
        Person admin = app.person(id, AccountRole.ADMIN);
        app.settings(admin, true, false);
        String token = app.token(admin, EVERY_READ);
        for (int i = 0; i < 120; i++) {
            app.local(token, "/session").andExpect(status().isOk());
        }
        app.local(token, "/session").andExpect(status().isTooManyRequests()).andExpect(header().exists("Retry-After"))
                .andExpect(jsonPath("$.code").value("assistant.tooManyRequests"));
        // The limit is of the token, not of the association.
        app.local(app.token(admin, EVERY_READ), "/session").andExpect(status().isOk());
    }

    private List<String> actions(long associationId) {
        return audit.findAll().stream().filter(entry -> Long.valueOf(associationId).equals(entry.getAssociationId()))
                .sorted(java.util.Comparator.comparing(AuditEntry::getId)).map(AuditEntry::getAction)
                .filter(action -> action.startsWith("AI_")).toList();
    }
}
