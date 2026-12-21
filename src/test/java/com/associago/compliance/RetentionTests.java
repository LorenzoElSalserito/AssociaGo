package com.associago.compliance;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.association.repository.AssociationRepository;
import com.associago.event.Event;
import com.associago.event.EventParticipant;
import com.associago.event.repository.EventParticipantRepository;
import com.associago.event.repository.EventRepository;
import com.associago.member.MedicalCertificate;
import com.associago.member.repository.MedicalCertificateRepository;
import com.associago.membership.UserAssociation;
import com.associago.membership.register.MembershipRegisterService;
import com.associago.membership.register.RegisterLine;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Retention of personal data (owner decision of 2026-12-13): 15 years after the last relationship with any
 * association a person is anonymized, only once someone confirms; the members register keeps the names.
 */
@SpringBootTest
@AutoConfigureMockMvc
class RetentionTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    private static final String PATH = "/api/v1/privacy/retention";

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associationService;
    @Autowired private AssociationRepository associations;
    @Autowired private UserRepository users;
    @Autowired private UserAssociationRepository memberships;
    @Autowired private MedicalCertificateRepository certificates;
    @Autowired private EventRepository events;
    @Autowired private EventParticipantRepository participants;
    @Autowired private MembershipRegisterService register;
    @Autowired private AuditLogRepository audit;
    private final ObjectMapper json = new ObjectMapper();

    private final LocalDate today = LocalDate.now();
    private final LocalDate cutoff = today.minusYears(RetentionService.YEARS);
    private Long mine;
    private Long other;

    @BeforeEach
    void setUp() {
        mine = association("Circolo Aurora");
        other = association("Ente vicino");
    }

    @Test
    void onlyPeopleWhoseLastRelationshipEndedFifteenYearsAgoAreDue() throws Exception {
        User old = person("Vecchi", "Mario");
        member(old, mine, "RESIGNED", cutoff.minusYears(1));
        User boundary = person("Limite", "Anna");
        member(boundary, mine, "EXPIRED", cutoff);
        User recent = person("Recenti", "Luca");
        member(recent, mine, "RESIGNED", cutoff.plusDays(1));
        User elsewhere = person("Altrove", "Sara");
        member(elsewhere, mine, "RESIGNED", cutoff.minusYears(2));
        member(elsewhere, other, "ACTIVE", null);
        User guestLater = person("Ospite", "Piero");
        member(guestLater, mine, "EXCLUDED", cutoff.minusYears(3));
        // Registered to an event today (registration date = now): the relationship is recent.
        participant(event(mine, cutoff.minusYears(3)), guestLater, null);

        JsonNode overview = body(mockMvc.perform(get(PATH).header("X-Association-Id", mine)).andExpect(status().isOk()));
        assertThat(overview.get("years").asInt()).isEqualTo(15);
        assertThat(overview.get("cutoff").asText()).isEqualTo(cutoff.toString());
        List<Long> due = new ArrayList<>();
        overview.get("people").forEach(person -> due.add(person.get("id").asLong()));
        assertThat(due).containsExactly(old.getId(), boundary.getId());
        assertThat(overview.get("people").get(0).get("lastRelationship").asText()).isEqualTo(cutoff.minusYears(1).toString());

        JsonNode elsewhereView = body(mockMvc.perform(get(PATH).header("X-Association-Id", other)).andExpect(status().isOk()));
        assertThat(elsewhereView.get("people")).isEmpty();
    }

    @Test
    void aConfirmedRunAnonymizesThePersonAndKeepsTheRegister() throws Exception {
        User old = person("Dimenticati", "Carla");
        member(old, mine, "RESIGNED", cutoff.minusDays(10));
        User recent = person("Presenti", "Ugo");
        member(recent, mine, "RESIGNED", cutoff.plusYears(1));
        Path file = Files.createTempFile("certificate", ".pdf");
        certificate(old, file);
        Event past = event(mine, cutoff.minusDays(1));
        EventParticipant guest = participant(past, null, "Gina Ospite");
        EventParticipant recentGuest = participant(event(mine, today.minusDays(1)), null, "Nuovo Ospite");

        JsonNode before = body(mockMvc.perform(get(PATH).header("X-Association-Id", mine)).andExpect(status().isOk()));
        assertThat(before.get("guests").asInt()).isEqualTo(1);

        send(post(PATH + "/anonymize"), mine, "{}").andExpect(status().isBadRequest());
        JsonNode result = body(send(post(PATH + "/anonymize"), mine,
                "{\"userIds\":[" + old.getId() + "," + recent.getId() + "]}").andExpect(status().isOk()));
        assertThat(result.get("people").asInt()).isEqualTo(1);
        assertThat(result.get("guests").asInt()).isEqualTo(1);

        User gone = users.findById(old.getId()).orElseThrow();
        assertThat(gone.getLastName()).isEqualTo(PersonAnonymizer.placeholder(old.getId()));
        assertThat(gone.getFirstName()).isEmpty();
        assertThat(gone.getTaxCode()).isNull();
        assertThat(gone.getEmail()).isNull();
        assertThat(gone.getPhone()).isNull();
        assertThat(gone.getBirthDate()).isNull();
        assertThat(gone.getAddress()).isNull();
        assertThat(gone.getAnonymizedAt()).isNotNull();
        assertThat(users.findById(recent.getId()).orElseThrow().getLastName()).isEqualTo("Presenti");

        assertThat(certificates.findAll()).noneMatch(c -> old.getId().equals(c.getUserId()));
        assertThat(file).doesNotExist();
        assertThat(participants.findById(guest.getId()).orElseThrow().getGuestName()).startsWith(PersonAnonymizer.PLACEHOLDER);
        assertThat(participants.findById(guest.getId()).orElseThrow().getGuestEmail()).isNull();
        assertThat(participants.findById(recentGuest.getId()).orElseThrow().getGuestName()).isEqualTo("Nuovo Ospite");

        RegisterLine line = register.lines(mine, null).stream()
                .filter(l -> old.getId().equals(l.userId())).findFirst().orElseThrow();
        assertThat(line.lastName()).isEqualTo("Dimenticati");

        assertThat(audit.findByEntityTypeAndEntityIdOrderByCreatedAtDesc("User", old.getId()))
                .anyMatch(entry -> "ANONYMIZE".equals(entry.getAction()));

        mockMvc.perform(put("/api/v1/users/{id}", old.getId()).header("X-Association-Id", mine)
                .contentType(MediaType.APPLICATION_JSON).content("{\"firstName\":\"Carla\",\"lastName\":\"Dimenticati\"}"))
                .andExpect(status().isBadRequest());

        JsonNode after = body(mockMvc.perform(get(PATH).header("X-Association-Id", mine)).andExpect(status().isOk()));
        assertThat(after.get("people")).isEmpty();
        assertThat(after.get("guests").asInt()).isZero();
    }

    private User person(String lastName, String firstName) {
        User user = new User();
        user.setLastName(lastName);
        user.setFirstName(firstName);
        user.setTaxCode(("T" + UUID.randomUUID().toString().replace("-", "")).substring(0, 16).toUpperCase());
        user.setEmail(lastName.toLowerCase() + "@example.org");
        user.setPhone("0123456789");
        user.setBirthDate(LocalDate.of(1960, 5, 1));
        user.setAddress("Via Roma 1");
        return users.save(user);
    }

    private void member(User user, Long associationId, String status, LocalDate exit) {
        UserAssociation membership = new UserAssociation();
        membership.setUser(user);
        membership.setAssociation(associations.findById(associationId).orElseThrow());
        membership.setJoinDate(LocalDate.of(1990, 1, 1));
        membership.setStatus(status);
        membership.setExitDate(exit);
        memberships.save(membership);
    }

    private void certificate(User user, Path file) {
        MedicalCertificate certificate = new MedicalCertificate();
        certificate.setUserId(user.getId());
        certificate.setAssociationId(mine);
        certificate.setCertificateType("NON_AGONISTIC");
        certificate.setIssuedBy("Dott. Bianchi");
        certificate.setFilePath(file.toString());
        certificate.setStatus("EXPIRED");
        certificates.save(certificate);
    }

    private Event event(Long associationId, LocalDate day) {
        Event event = new Event();
        event.setAssociationId(associationId);
        event.setName("Festa " + day);
        event.setStartDatetime(day.atTime(18, 0));
        event.setEndDatetime(day.atTime(23, 0));
        event.setStatus("COMPLETED");
        return events.save(event);
    }

    private EventParticipant participant(Event event, User user, String guestName) {
        EventParticipant participant = new EventParticipant();
        participant.setEvent(event);
        participant.setUser(user);
        participant.setGuestName(guestName);
        participant.setGuestEmail(guestName == null ? null : "ospite@example.org");
        return participants.save(participant);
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
        String slug = "retention-" + UUID.randomUUID();
        association.setName(name);
        association.setSlug(slug);
        association.setEmail(slug + "@example.org");
        association.setPassword("secret-password");
        association.setType("APS");
        return associationService.create(association).getId();
    }
}
