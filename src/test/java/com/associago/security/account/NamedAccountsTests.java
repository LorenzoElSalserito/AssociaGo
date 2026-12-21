package com.associago.security.account;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.compliance.AuditEntry;
import com.associago.compliance.AuditLogRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Named accounts and roles (B-15, owner decisions of 2026-12-15): accounts per association, mandatory setup
 * for associations of earlier versions, the 7 roles enforced by the backend.
 */
@SpringBootTest
@AutoConfigureMockMvc
class NamedAccountsTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    private static final String NO_SESSION = "none";
    private static final String PASSWORD = "Correct-Horse-42";

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associationService;
    @Autowired private AuditLogRepository audit;
    private final ObjectMapper json = new ObjectMapper();

    @Test
    void aNewAssociationGetsItsAdministratorAndSignsInByName() throws Exception {
        long id = setup("Circolo Nominale", "presidenza", PASSWORD);
        JsonNode login = login(id, "Presidenza", PASSWORD).andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString().transform(this::read);
        assertThat(login.path("account").path("role").asText()).isEqualTo("ADMIN");
        assertThat(login.path("mustChangePassword").asBoolean()).isFalse();
        String session = login.path("sessionToken").asText();

        mockMvc.perform(get("/api/v1/auth/me").header(AccountSessions.HEADER, session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.account.username").value("presidenza"));
        // Without a session the API is closed; a request for another association is refused.
        mockMvc.perform(get("/api/v1/members").header(AccountSessions.HEADER, NO_SESSION))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("SESSION_REQUIRED"));
        long other = setup("Altro Circolo", "altro", PASSWORD);
        mockMvc.perform(get("/api/v1/members").header(AccountSessions.HEADER, session).header("X-Association-Id", other))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("OTHER_ASSOCIATION"));
        mockMvc.perform(put("/api/associations/" + other).header(AccountSessions.HEADER, session)
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isForbidden());
        // Without the header the session's association is used.
        mockMvc.perform(get("/api/v1/members").header(AccountSessions.HEADER, session)).andExpect(status().isOk());

        login(id, "presidenza", "wrong-password").andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("auth.invalidCredentials"));
        login(id, "nobody", PASSWORD).andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/auth/logout").header(AccountSessions.HEADER, session)).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/auth/me").header(AccountSessions.HEADER, session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void anAssociationOfAnEarlierVersionMustSetUpItsFirstAccount() throws Exception {
        Association legacy = new Association();
        legacy.setName("Circolo Storico");
        legacy.setSlug("storico-" + UUID.randomUUID());
        legacy.setEmail("storico@example.invalid");
        legacy.setPassword("old-password");
        legacy.setTaxCode("12345678901");
        long id = associationService.create(legacy).getId();

        mockMvc.perform(get("/api/auth/associations").header(AccountSessions.HEADER, NO_SESSION))
                .andExpect(status().isOk());
        JsonNode first = read(login(id, null, "old-password").andExpect(status().isOk())
                .andExpect(jsonPath("$.setupRequired").value(true))
                .andExpect(jsonPath("$.sessionToken").doesNotExist())
                .andReturn().getResponse().getContentAsString());
        String setupToken = first.path("setupToken").asText();

        // The setup token opens nothing else.
        mockMvc.perform(get("/api/v1/members").header(AccountSessions.HEADER, setupToken))
                .andExpect(status().isUnauthorized());
        Map<String, Object> setup = new LinkedHashMap<>();
        setup.put("setupToken", setupToken);
        setup.put("username", "segreteria");
        setup.put("displayName", "Anna Segreteria");
        setup.put("password", "short");
        send(post("/api/v1/auth/setup-account"), setup).andExpect(status().isBadRequest());

        setupToken = read(login(id, null, "old-password").andReturn().getResponse().getContentAsString())
                .path("setupToken").asText();
        setup.put("setupToken", setupToken);
        setup.put("password", PASSWORD);
        send(post("/api/v1/auth/setup-account"), setup)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sessionToken").isString())
                .andExpect(jsonPath("$.account.role").value("ADMIN"));
        // A setup token is used once, and the old password no longer opens anything.
        send(post("/api/v1/auth/setup-account"), setup).andExpect(status().isUnauthorized());
        login(id, null, "old-password").andExpect(status().isUnauthorized());
        login(id, "segreteria", PASSWORD).andExpect(status().isOk());
    }

    @Test
    void rolesDecideWhatEachAccountMayChange() throws Exception {
        long id = setup("Circolo dei Ruoli", "admin", PASSWORD);
        String admin = session(id, "admin", PASSWORD);

        Map<String, Object> treasurer = Map.of("username", "tesoriere", "displayName", "Teo Tesoriere",
                "role", "TREASURER", "password", "First-Password-1");
        send(post("/api/v1/accounts").header(AccountSessions.HEADER, admin), treasurer)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.mustChangePassword").value(true));
        send(post("/api/v1/accounts").header(AccountSessions.HEADER, admin), treasurer)
                .andExpect(status().isBadRequest());
        JsonNode login = read(login(id, "tesoriere", "First-Password-1").andReturn().getResponse().getContentAsString());
        assertThat(login.path("mustChangePassword").asBoolean()).isTrue();
        String tesoriere = login.path("sessionToken").asText();

        mockMvc.perform(get("/api/v1/members").header(AccountSessions.HEADER, tesoriere)).andExpect(status().isOk());
        send(post("/api/v1/memberships").header(AccountSessions.HEADER, tesoriere), Map.of())
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ROLE_FORBIDDEN"));
        mockMvc.perform(get("/api/v1/accounts").header(AccountSessions.HEADER, tesoriere))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/backup/schedule").header(AccountSessions.HEADER, tesoriere))
                .andExpect(status().isForbidden());
        send(post("/api/v1/payment-methods").header(AccountSessions.HEADER, tesoriere),
                Map.of("name", "Bonifico " + UUID.randomUUID(), "type", "BANK_TRANSFER"))
                .andExpect(result -> assertThat(result.getResponse().getStatus()).isNotIn(401, 403));

        // Own password: the current one is asked again.
        send(post("/api/v1/auth/change-password").header(AccountSessions.HEADER, tesoriere),
                Map.of("currentPassword", "wrong", "newPassword", "Second-Password-2"))
                .andExpect(status().isBadRequest());
        send(post("/api/v1/auth/change-password").header(AccountSessions.HEADER, tesoriere),
                Map.of("currentPassword", "First-Password-1", "newPassword", "Second-Password-2"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mustChangePassword").value(false));

        // The role changes at once in the open session; the last administrator stays.
        long treasurerId = accountId(admin, "tesoriere");
        send(put("/api/v1/accounts/" + treasurerId).header(AccountSessions.HEADER, admin), Map.of("role", "READ_ONLY"))
                .andExpect(status().isOk());
        send(post("/api/v1/payment-methods").header(AccountSessions.HEADER, tesoriere), Map.of("name", "Contanti"))
                .andExpect(status().isForbidden());
        long adminId = accountId(admin, "admin");
        send(put("/api/v1/accounts/" + adminId).header(AccountSessions.HEADER, admin), Map.of("role", "SECRETARY"))
                .andExpect(status().isBadRequest());
        send(put("/api/v1/accounts/" + treasurerId).header(AccountSessions.HEADER, admin), Map.of("active", false))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/members").header(AccountSessions.HEADER, tesoriere))
                .andExpect(status().isUnauthorized());
        login(id, "tesoriere", "Second-Password-2").andExpect(status().isUnauthorized());

        // The audit log names who acted.
        assertThat(audit.findAll()).filteredOn(entry -> "ACCOUNT_CREATE".equals(entry.getAction())
                        && Long.valueOf(id).equals(entry.getAssociationId()))
                .extracting(AuditEntry::getActorName).containsExactly("admin");
    }

    @Test
    void wrongPasswordsMakeTheNextTryWait() throws Exception {
        long id = setup("Circolo Prudente", "prudente", PASSWORD);
        for (int i = 0; i < LoginThrottle.FREE_ATTEMPTS; i++) {
            login(id, "prudente", "wrong-" + i).andExpect(status().isUnauthorized());
        }
        login(id, "prudente", PASSWORD).andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("auth.tooManyAttempts"));
        login(id, "altro", "x").andExpect(status().isUnauthorized());
    }

    @Test
    void keepMeSignedInAndRecoveryWork() throws Exception {
        long id = setup("Circolo Memore", "memore", PASSWORD);
        Map<String, Object> body = new LinkedHashMap<>(Map.of("associationId", id, "username", "memore",
                "password", PASSWORD, "remember", true));
        String remember = read(send(post("/api/auth/login"), body).andReturn().getResponse().getContentAsString())
                .path("rememberToken").asText();
        assertThat(remember).hasSizeGreaterThan(40);
        JsonNode resumed = read(send(post("/api/v1/auth/resume"), Map.of("rememberToken", remember))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
        send(post("/api/v1/auth/logout").header(AccountSessions.HEADER, resumed.path("sessionToken").asText()),
                Map.of("rememberToken", remember)).andExpect(status().isOk());
        send(post("/api/v1/auth/resume"), Map.of("rememberToken", remember)).andExpect(status().isUnauthorized());

        // Recovery: the tax code first, then a new password for one of the administrators.
        send(post("/api/auth/recovery/admins"), Map.of("associationId", id, "fiscalCode", "00000000000"))
                .andExpect(status().isUnauthorized());
        send(post("/api/auth/recovery/admins"), Map.of("associationId", id, "fiscalCode", "98765432109"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.admins[0]").value("memore"));
        send(post("/api/auth/recovery/reset-password"), Map.of("associationId", id, "fiscalCode", "98765432109",
                "username", "memore", "newPassword", "Recovered-Pass-9")).andExpect(status().isOk());
        login(id, "memore", "Recovered-Pass-9").andExpect(status().isOk());
    }

    private long setup(String name, String admin, String password) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("name", name);
        body.put("slug", "b15-" + UUID.randomUUID());
        body.put("email", "b15@example.invalid");
        body.put("password", password);
        body.put("taxCode", "98765432109");
        body.put("type", "APS");
        body.put("adminUsername", admin);
        body.put("adminName", admin);
        return read(send(post("/api/associations/setup").header(AccountSessions.HEADER, NO_SESSION), body)
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString()).path("id").asLong();
    }

    private String session(long id, String username, String password) throws Exception {
        return read(login(id, username, password).andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString()).path("sessionToken").asText();
    }

    private long accountId(String session, String username) throws Exception {
        JsonNode list = read(mockMvc.perform(get("/api/v1/accounts").header(AccountSessions.HEADER, session))
                .andReturn().getResponse().getContentAsString());
        for (JsonNode account : list) {
            if (username.equals(account.path("username").asText())) {
                return account.path("id").asLong();
            }
        }
        throw new AssertionError("no account " + username);
    }

    private ResultActions login(long associationId, String username, String password) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("associationId", associationId);
        body.put("username", username);
        body.put("password", password);
        return send(post("/api/auth/login"), body);
    }

    // A request without its own session goes out with an unknown one, so the test's admin session is not added;
    // the server reads the first value, so a session given by the caller wins.
    private ResultActions send(MockHttpServletRequestBuilder request, Object body) throws Exception {
        return mockMvc.perform(request.header(AccountSessions.HEADER, NO_SESSION)
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)));
    }

    private JsonNode read(String body) {
        try {
            return json.readTree(body);
        } catch (Exception e) {
            throw new AssertionError(e);
        }
    }
}
