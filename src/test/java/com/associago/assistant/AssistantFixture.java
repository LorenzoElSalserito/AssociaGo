package com.associago.assistant;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.security.account.AccountPrincipal;
import com.associago.security.account.AccountRole;
import com.associago.security.account.AccountSessions;
import com.associago.security.account.AppAccount;
import com.associago.security.account.AppAccountRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Associations, accounts with a role and their assistant tokens, through the same endpoints the app uses. */
record AssistantFixture(MockMvc mockMvc, AssociationService associations, AppAccountRepository accounts,
                        AccountSessions sessions, PasswordEncoder encoder) {

    static final String LOCAL = "/api/local/v1";
    static final String PASSWORD = "Correct-Horse-42";
    static final List<String> EVERY_READ = List.of("association:read", "activities:read", "governance:read", "finance:read",
            "members:read");
    private static final ObjectMapper JSON = new ObjectMapper();

    /** An account of an association and its open session. */
    record Person(long associationId, AppAccount account, String session) {
    }

    long association(String name) {
        Association association = new Association();
        association.setName(name);
        association.setSlug("ai-" + UUID.randomUUID());
        association.setEmail("ai@example.invalid");
        association.setPassword("old-password");
        association.setTaxCode("12345678901");
        return associations.create(association).getId();
    }

    Person person(long associationId, AccountRole role) {
        AppAccount account = new AppAccount();
        account.setAssociationId(associationId);
        account.setUsername(role.name().toLowerCase(java.util.Locale.ROOT) + "-" + UUID.randomUUID().toString().substring(0, 8));
        account.setDisplayName("Account " + role);
        account.setRole(role);
        account.setPasswordHash(encoder.encode(PASSWORD));
        account.setCreatedAt(LocalDateTime.now());
        AppAccount saved = accounts.save(account);
        return new Person(associationId, saved, sessions.open(AccountPrincipal.of(saved)));
    }

    ResultActions settings(Person person, boolean enabled, boolean people) throws Exception {
        return as(person, put("/api/v1/assistants/settings"), Map.of("enabled", enabled, "peopleAllowed", people));
    }

    ResultActions create(Person person, int days, List<String> scopes) throws Exception {
        return as(person, post("/api/v1/assistants/tokens"), Map.of("name", "Assistant", "scopes", scopes, "days", days));
    }

    String token(Person person, List<String> scopes) throws Exception {
        return read(create(person, 30, scopes).andExpect(status().isCreated())).path("token").asText();
    }

    ResultActions local(String token, String path) throws Exception {
        return mockMvc.perform(get(LOCAL + path).header("Authorization", "Bearer " + token));
    }

    ResultActions local(String token, String path, Object body) throws Exception {
        return mockMvc.perform(post(LOCAL + path).header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON).content(JSON.writeValueAsString(body)));
    }

    ResultActions as(Person person, MockHttpServletRequestBuilder request, Object body) throws Exception {
        MockHttpServletRequestBuilder signed = request.header(AccountSessions.HEADER, person.session());
        return mockMvc.perform(body == null ? signed
                : signed.contentType(MediaType.APPLICATION_JSON).content(JSON.writeValueAsString(body)));
    }

    static JsonNode read(ResultActions result) throws Exception {
        return JSON.readTree(result.andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8));
    }
}
