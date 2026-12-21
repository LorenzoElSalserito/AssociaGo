package com.associago.compliance;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.association.repository.AssociationRepository;
import com.associago.membership.UserAssociation;
import com.associago.membership.register.MembershipRegisterService;
import com.associago.membership.register.RegisterLine;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.security.access.AccessPolicy;
import com.associago.security.account.AccountRole;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * "Anonymize now" for an accepted erasure request (owner decision of 2026-12-17): before the 15 years, only for a
 * person whose memberships have all ended everywhere; the request closes as answered and the register keeps the name.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ErasureTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    private static final String PATH = "/api/v1/privacy/requests";

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associationService;
    @Autowired private AssociationRepository associations;
    @Autowired private UserRepository users;
    @Autowired private UserAssociationRepository memberships;
    @Autowired private MembershipRegisterService register;
    @Autowired private AuditLogRepository audit;
    private final ObjectMapper json = new ObjectMapper();

    private final LocalDate today = LocalDate.now();
    private Long mine;
    private Long other;

    @BeforeEach
    void setUp() {
        mine = association("Circolo Ponente");
        other = association("Ente a levante");
    }

    @Test
    void onlyPeopleWithEveryMembershipEndedCanBeAnonymizedNow() throws Exception {
        User left = person("Usciti", "Marta");
        member(left, mine, "RESIGNED", today.minusMonths(2));
        User active = person("Attivi", "Paolo");
        member(active, mine, "ACTIVE", null);
        User elsewhere = person("Altrove", "Rita");
        member(elsewhere, mine, "RESIGNED", today.minusMonths(1));
        member(elsewhere, other, "ACTIVE", null);

        List<Long> erasable = new ArrayList<>();
        body(mockMvc.perform(get(PATH + "/erasable-people").header("X-Association-Id", mine)).andExpect(status().isOk()))
                .forEach(person -> erasable.add(person.get("id").asLong()));
        assertThat(erasable).containsExactly(left.getId());

        long request = request("Rita Altrove", "ERASURE");
        send(post(PATH + "/" + request + "/anonymize"), mine,
                "{\"userId\":" + elsewhere.getId() + ",\"outcome\":\"Dati anonimizzati\"}").andExpect(status().isBadRequest());
        assertThat(users.findById(elsewhere.getId()).orElseThrow().getAnonymizedAt()).isNull();
    }

    @Test
    void anonymizeNowClosesTheRequestAndKeepsTheRegister() throws Exception {
        User left = person("Cancellati", "Bruno");
        member(left, mine, "RESIGNED", today.minusMonths(3));
        long access = request("Bruno Cancellati", "ACCESS");
        long erasure = request("Bruno Cancellati", "ERASURE");

        send(post(PATH + "/" + access + "/anonymize"), mine,
                "{\"userId\":" + left.getId() + ",\"outcome\":\"x\"}").andExpect(status().isBadRequest());
        send(post(PATH + "/" + erasure + "/anonymize"), mine, "{\"outcome\":\"x\"}").andExpect(status().isBadRequest());
        send(post(PATH + "/" + erasure + "/anonymize"), mine, "{\"userId\":" + left.getId() + ",\"outcome\":\" \"}")
                .andExpect(status().isBadRequest());
        send(post(PATH + "/" + erasure + "/anonymize"), other,
                "{\"userId\":" + left.getId() + ",\"outcome\":\"x\"}").andExpect(status().isNotFound());

        JsonNode closed = body(send(post(PATH + "/" + erasure + "/anonymize"), mine,
                "{\"userId\":" + left.getId() + ",\"outcome\":\"Dati personali anonimizzati\"}").andExpect(status().isOk()));
        assertThat(closed.get("status").asText()).isEqualTo("COMPLETED");
        assertThat(closed.get("closedOn").asText()).isEqualTo(today.toString());
        assertThat(closed.get("outcome").asText()).isEqualTo("Dati personali anonimizzati");
        assertThat(closed.get("subjectName").asText()).isEqualTo(PersonAnonymizer.placeholder(left.getId()));
        assertThat(closed.get("userId").asLong()).isEqualTo(left.getId());

        User gone = users.findById(left.getId()).orElseThrow();
        assertThat(gone.getAnonymizedAt()).isNotNull();
        assertThat(gone.getLastName()).isEqualTo(PersonAnonymizer.placeholder(left.getId()));
        assertThat(gone.getTaxCode()).isNull();
        RegisterLine line = register.lines(mine, null).stream()
                .filter(l -> left.getId().equals(l.userId())).findFirst().orElseThrow();
        assertThat(line.lastName()).isEqualTo("Cancellati");
        assertThat(audit.findByEntityTypeAndEntityIdOrderByCreatedAtDesc("User", left.getId()))
                .anyMatch(entry -> "ANONYMIZE".equals(entry.getAction())
                        && ("erasure request " + erasure).equals(entry.getDescription()));

        send(post(PATH + "/" + erasure + "/anonymize"), mine,
                "{\"userId\":" + left.getId() + ",\"outcome\":\"x\"}").andExpect(status().isBadRequest());
        assertThat(body(mockMvc.perform(get(PATH + "/erasable-people").header("X-Association-Id", mine))
                .andExpect(status().isOk()))).isEmpty();
    }

    @Test
    void onlyAdministratorAndPresidentMayAnonymizeNow() {
        AccessPolicy.Area area = AccessPolicy.areaOf("/privacy/requests/7/anonymize", "POST").orElseThrow();
        assertThat(area).isEqualTo(AccessPolicy.Area.RETENTION);
        assertThat(area.allows(AccountRole.ADMIN, true)).isTrue();
        assertThat(area.allows(AccountRole.PRESIDENT, true)).isTrue();
        assertThat(area.allows(AccountRole.SECRETARY, true)).isFalse();
        assertThat(area.allows(AccountRole.AUDITOR, true)).isFalse();
        assertThat(AccessPolicy.areaOf("/privacy/requests/erasable-people", "GET")).contains(AccessPolicy.Area.RETENTION);
        assertThat(AccessPolicy.areaOf("/privacy/requests/7/close", "POST")).contains(AccessPolicy.Area.PRIVACY);
    }

    private long request(String name, String type) throws Exception {
        return body(send(post(PATH), mine, "{\"subjectName\":\"" + name + "\",\"requestType\":\"" + type
                + "\",\"receivedOn\":\"" + today + "\"}").andExpect(status().isOk())).get("id").asLong();
    }

    private User person(String lastName, String firstName) {
        User user = new User();
        user.setLastName(lastName);
        user.setFirstName(firstName);
        user.setTaxCode(("E" + UUID.randomUUID().toString().replace("-", "")).substring(0, 16).toUpperCase());
        user.setEmail(lastName.toLowerCase() + "@example.org");
        return users.save(user);
    }

    private void member(User user, Long associationId, String status, LocalDate exit) {
        UserAssociation membership = new UserAssociation();
        membership.setUser(user);
        membership.setAssociation(associations.findById(associationId).orElseThrow());
        membership.setJoinDate(LocalDate.of(2010, 1, 1));
        membership.setStatus(status);
        membership.setExitDate(exit);
        memberships.save(membership);
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request,
                               Long association, String content) throws Exception {
        return mockMvc.perform(request.header("X-Association-Id", association)
                .contentType(MediaType.APPLICATION_JSON).content(content));
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andReturn().getResponse().getContentAsString());
    }

    private Long association(String name) {
        Association association = new Association();
        String slug = "erasure-" + UUID.randomUUID();
        association.setName(name);
        association.setSlug(slug);
        association.setEmail(slug + "@example.org");
        association.setPassword("secret-password");
        association.setType("APS");
        return associationService.create(association).getId();
    }
}
