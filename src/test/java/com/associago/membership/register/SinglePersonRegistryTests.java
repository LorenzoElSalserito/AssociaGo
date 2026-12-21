package com.associago.membership.register;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.association.repository.AssociationRepository;
import com.associago.membership.MembershipService;
import com.associago.membership.UserAssociation;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.review.DataReviewItem;
import com.associago.review.DataReviewRepository;
import com.associago.shared.tenant.AssociationScope;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import java.io.File;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * ADR-015: members are persons with a membership, the register follows every
 * change, data a migration could not place is completed by the user step by
 * step, and merging is only a fallback.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SinglePersonRegistryTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private AssociationService associationService;
    @Autowired private AssociationRepository associations;
    @Autowired private UserRepository users;
    @Autowired private UserAssociationRepository memberships;
    @Autowired private DataReviewRepository reviews;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MembershipService membershipService;

    private Long mine;
    private Long other;

    private Long newAssociation(String name) {
        Association a = new Association();
        String slug = "registry-" + UUID.randomUUID();
        a.setName(name);
        a.setSlug(slug);
        a.setEmail(slug + "@example.org");
        a.setPassword("secret-password");
        a.setType("APS");
        a.setTaxCode("12345678901");
        return associationService.create(a).getId();
    }

    @BeforeEach
    void setUp() {
        mine = newAssociation("Circolo");
        other = newAssociation("Altro ente");
    }

    // Consents keep the original FK to associations without cascade: other suites delete associations.
    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM member_consents WHERE association_id IN (?, ?)", mine, other);
    }

    private User person(String first, String last, String taxCode, String email) {
        User user = new User();
        user.setFirstName(first);
        user.setLastName(last);
        user.setTaxCode(taxCode);
        user.setEmail(email);
        return users.saveAndFlush(user);
    }

    private static String taxCode() {
        StringBuilder code = new StringBuilder("TST");
        ThreadLocalRandom random = ThreadLocalRandom.current();
        while (code.length() < 16) {
            code.append((char) ('A' + random.nextInt(26)));
        }
        return code.toString();
    }

    private UserAssociation enrol(User user, Long associationId, LocalDate joinDate) {
        UserAssociation membership = new UserAssociation();
        membership.setUser(user);
        membership.setAssociation(associations.findById(associationId).orElseThrow());
        membership.setStatus("ACTIVE");
        membership.setJoinDate(joinDate);
        membership.setMembershipCardNumber("C-" + user.getId());
        return memberships.saveAndFlush(membership);
    }

    private JsonNode json(org.springframework.test.web.servlet.ResultActions actions) throws Exception {
        return objectMapper.readTree(actions.andReturn().getResponse().getContentAsString());
    }

    @Test
    void aCardNumberBelongsToOneMembershipOfTheAssociation() {
        UserAssociation first = enrol(person("Ugo", "Verdi", taxCode(), null), mine, LocalDate.of(2025, 3, 1));
        UserAssociation second = enrol(person("Vera", "Bianchi", taxCode(), null), mine, LocalDate.of(2025, 3, 1));
        UserAssociation elsewhere = enrol(person("Zeno", "Gialli", taxCode(), null), other, LocalDate.of(2025, 3, 1));
        first.setMembershipCardNumber("T-77");
        membershipService.save(first);
        second.setMembershipCardNumber(" t-77 ");
        assertThatThrownBy(() -> membershipService.save(second))
                .isInstanceOf(com.associago.shared.i18n.LocalizedException.class)
                .hasMessageContaining("membership.cardNumberInUse");
        // Another association may use the same number; a blank number is no number.
        elsewhere.setMembershipCardNumber("T-77");
        membershipService.save(elsewhere);
        second.setMembershipCardNumber("  ");
        assertThat(membershipService.save(second).getMembershipCardNumber()).isNull();
        // The database refuses it too (V47 unique index).
        assertThatThrownBy(() -> jdbc.update("UPDATE user_associations SET membership_card_number = 'T-77' WHERE id = ?", second.getId()))
                .hasMessageContaining("UNIQUE");
    }

    @Test
    void votesAndAttendanceKeepTheMembershipAndThePerson() throws Exception {
        User voter = person("Olga", "Neri", taxCode(), null);
        UserAssociation membership = enrol(voter, mine, LocalDate.of(2025, 4, 1));
        jdbc.update("INSERT INTO assemblies (title, date, type, status, association_id) VALUES ('Ordinaria', 1, 'ORDINARY', 'CLOSED', ?)", mine);
        Long assembly = jdbc.queryForObject("SELECT max(id) FROM assemblies", Long.class);
        try {
            jdbc.update("INSERT INTO assembly_participants (assembly_id, user_association_id, participation_type) VALUES (?, ?, 'PRESENT')",
                    assembly, membership.getId());
            mockMvc.perform(delete("/api/v1/memberships/{id}", membership.getId()).header(AssociationScope.HEADER, mine))
                    .andExpect(status().isBadRequest());
            mockMvc.perform(delete("/api/v1/users/{id}", voter.getId()).header(AssociationScope.HEADER, mine))
                    .andExpect(status().isBadRequest());
            assertThat(memberships.findById(membership.getId())).isPresent();
        } finally {
            jdbc.update("DELETE FROM assemblies WHERE id = ?", assembly);
        }
        // Without minutes the membership can go.
        mockMvc.perform(delete("/api/v1/memberships/{id}", membership.getId()).header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk());
    }

    @Test
    void theStepsOfV47FixCardsAssignRowsAndShowParkedData() throws Exception {
        UserAssociation holder = enrol(person("Pia", "Rosa", taxCode(), null), mine, LocalDate.of(2025, 5, 1));
        UserAssociation lost = enrol(person("Rino", "Viola", taxCode(), null), mine, LocalDate.of(2025, 5, 1));
        jdbc.update("UPDATE user_associations SET membership_card_number = 'D-1' WHERE id = ?", holder.getId());
        jdbc.update("UPDATE user_associations SET membership_card_number = NULL WHERE id = ?", lost.getId());
        DataReviewItem card = review(mine, "DUPLICATE_CARD_NUMBER", "UserAssociation", lost.getId(), lost.getUser().getId(), "D-1");
        jdbc.update("INSERT INTO assemblies (title, date, type, status, association_id) VALUES ('Senza ente', 1, 'ORDINARY', 'DRAFT', NULL)");
        Long orphanAssembly = jdbc.queryForObject("SELECT max(id) FROM assemblies", Long.class);
        DataReviewItem row = review(null, "ROW_WITHOUT_ASSOCIATION", "assemblies", orphanAssembly, 0L, "Senza ente");
        jdbc.update("INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source) VALUES (?, 'assembly_votes', 41,"
                + " 'motion_id -> assembly_motions 31; ', '{\"id\":41,\"vote\":\"FOR\"}', 'TEST')", mine);
        Long parkedId = jdbc.queryForObject("SELECT max(id) FROM parked_rows", Long.class);
        DataReviewItem parked = review(mine, "PARKED_ROW", "assembly_votes", 41L, parkedId, "motion_id -> assembly_motions 31; ");
        try {
            JsonNode open = json(mockMvc.perform(get("/api/v1/data-review").header(AssociationScope.HEADER, mine)).andExpect(status().isOk()));
            JsonNode cardView = find(open, card.getId());
            assertThat(cardView.path("holder").path("membership_id").asLong()).isEqualTo(holder.getId());
            assertThat(cardView.path("actions").toString()).contains("CARD", "CONFIRM");
            assertThat(find(open, parked.getId()).path("parked").path("data").path("vote").asText()).isEqualTo("FOR");
            // The number already held is refused; a new one is checked and saved.
            mockMvc.perform(post("/api/v1/data-review/{id}/resolve", card.getId()).header(AssociationScope.HEADER, mine)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"CARD\",\"membership\":{\"cardNumber\":\"d-1\"}}"))
                    .andExpect(status().isBadRequest());
            mockMvc.perform(post("/api/v1/data-review/{id}/resolve", card.getId()).header(AssociationScope.HEADER, mine)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"CARD\",\"membership\":{\"cardNumber\":\"D-2\"}}"))
                    .andExpect(status().isOk());
            assertThat(memberships.findById(lost.getId()).orElseThrow().getMembershipCardNumber()).isEqualTo("D-2");
            mockMvc.perform(post("/api/v1/data-review/{id}/resolve", row.getId()).header(AssociationScope.HEADER, mine)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"ASSIGN\"}"))
                    .andExpect(status().isOk());
            assertThat(jdbc.queryForObject("SELECT association_id FROM assemblies WHERE id = ?", Long.class, orphanAssembly)).isEqualTo(mine);
            mockMvc.perform(post("/api/v1/data-review/{id}/resolve", parked.getId()).header(AssociationScope.HEADER, mine)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"CONFIRM\"}"))
                    .andExpect(status().isOk());
            // Parked data stay: confirming only closes the step.
            assertThat(jdbc.queryForObject("SELECT count(*) FROM parked_rows WHERE id = ?", Integer.class, parkedId)).isEqualTo(1);
        } finally {
            jdbc.update("DELETE FROM assemblies WHERE id = ?", orphanAssembly);
            jdbc.update("DELETE FROM parked_rows WHERE id = ?", parkedId);
        }
    }

    private DataReviewItem review(Long association, String kind, String entityType, Long entityId, Long relatedId, String details) {
        DataReviewItem item = new DataReviewItem();
        item.setAssociationId(association);
        item.setKind(kind);
        item.setEntityType(entityType);
        item.setEntityId(entityId);
        item.setRelatedId(relatedId);
        item.setDetails(details);
        item.setSource("TEST");
        return reviews.saveAndFlush(item);
    }

    private static JsonNode find(JsonNode list, Long id) {
        for (JsonNode node : list) {
            if (node.path("id").asLong() == id) {
                return node;
            }
        }
        throw new AssertionError("review item " + id + " not listed");
    }

    @Test
    void aPersonOfAnotherAssociationIsNotFoundHere() throws Exception {
        User mineOnly = person("Bruno", "Neri", taxCode(), null);
        enrol(mineOnly, mine, LocalDate.of(2025, 2, 1));
        User otherOnly = person("Carla", "Gialli", taxCode(), null);
        enrol(otherOnly, other, LocalDate.of(2025, 2, 1));
        User both = person("Dario", "Blu", taxCode(), null);
        enrol(both, mine, LocalDate.of(2025, 2, 1));
        enrol(both, other, LocalDate.of(2025, 2, 1));
        User unlinked = person("Elsa", "Viola", taxCode(), null);

        for (User visible : new User[] {mineOnly, both, unlinked}) {
            mockMvc.perform(get("/api/v1/users/{id}", visible.getId()).header(AssociationScope.HEADER, mine))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(get("/api/v1/users/{id}", otherOnly.getId()).header(AssociationScope.HEADER, mine))
                .andExpect(status().isNotFound());
        mockMvc.perform(put("/api/v1/users/{id}", otherOnly.getId()).header(AssociationScope.HEADER, mine)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"firstName\":\"Rubata\",\"lastName\":\"X\"}"))
                .andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/users/{id}", otherOnly.getId()).header(AssociationScope.HEADER, mine))
                .andExpect(status().isNotFound());
        assertThat(users.findById(otherOnly.getId()).orElseThrow().getFirstName()).isEqualTo("Carla");
        // A volunteer of this association is one of its people too.
        jdbc.update("INSERT INTO volunteers (user_id, association_id, status) VALUES (?, ?, 'ACTIVE')", otherOnly.getId(), mine);
        mockMvc.perform(get("/api/v1/users/{id}", otherOnly.getId()).header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk());
        jdbc.update("DELETE FROM volunteers WHERE user_id = ?", otherOnly.getId());
    }

    @Test
    void membersAreThePersonsOfTheActiveAssociationOnly() throws Exception {
        User ada = person("Ada", "Rossi", taxCode(), null);
        enrol(ada, mine, LocalDate.of(2025, 1, 10));

        JsonNode mineList = json(mockMvc.perform(get("/api/v1/members").header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk()));
        assertThat(mineList.findValuesAsText("id")).contains(String.valueOf(ada.getId()));
        JsonNode otherList = json(mockMvc.perform(get("/api/v1/members").header(AssociationScope.HEADER, other))
                .andExpect(status().isOk()));
        assertThat(otherList.findValuesAsText("id")).doesNotContain(String.valueOf(ada.getId()));
        mockMvc.perform(get("/api/v1/members")).andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/members").header(AssociationScope.HEADER, mine)
                .contentType(MediaType.APPLICATION_JSON).content("{}")).andExpect(status().is4xxClientError());

        // Lookup by tax code finds the shared person; another association's membership is not found.
        JsonNode found = json(mockMvc.perform(get("/api/v1/users/lookup").param("taxCode", ada.getTaxCode().toLowerCase())
                .header(AssociationScope.HEADER, other)).andExpect(status().isOk()));
        assertThat(found.get("id").asLong()).isEqualTo(ada.getId());
        assertThat(found.has("email")).isFalse();
        Long membershipId = memberships.findByUserIdAndAssociationId(ada.getId(), mine).orElseThrow().getId();
        mockMvc.perform(get("/api/v1/memberships/{id}", membershipId).header(AssociationScope.HEADER, other))
                .andExpect(status().isNotFound());
    }

    @Test
    void ceasingAMembershipKeepsThePersonInTheRegisterWithTheExitDate() throws Exception {
        User bruno = person("Bruno", "Verdi", taxCode(), null);
        UserAssociation membership = enrol(bruno, mine, LocalDate.of(2024, 3, 1));

        mockMvc.perform(post("/api/v1/memberships/{id}/cease", membership.getId()).header(AssociationScope.HEADER, mine)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"RESIGNED\",\"exitDate\":\"2026-06-30\",\"exitReason\":\"Trasferimento\"}"))
                .andExpect(status().isOk());

        JsonNode lines = json(mockMvc.perform(get("/api/v1/memberships/register").header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk()));
        assertThat(lines).hasSize(1);
        assertThat(lines.get(0).get("lastName").asText()).isEqualTo("Verdi");
        assertThat(lines.get(0).get("admissionDate").asText()).isEqualTo("2024-03-01");
        assertThat(lines.get(0).get("exitDate").asText()).isEqualTo("2026-06-30");
        assertThat(lines.get(0).get("exitReason").asText()).isEqualTo("Trasferimento");
        assertThat(lines.get(0).get("registerNumber").asInt()).isEqualTo(1);
        // A year after the exit the member is no longer in that year's register.
        assertThat(json(mockMvc.perform(get("/api/v1/memberships/register").param("year", "2027")
                .header(AssociationScope.HEADER, mine)))).isEmpty();

        byte[] pdf = mockMvc.perform(get("/api/v1/memberships/register/export").header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        assertThat(new String(pdf, 0, 5)).isEqualTo("%PDF-");
        String csv = mockMvc.perform(get("/api/v1/memberships/register/export").param("format", "csv")
                .header(AssociationScope.HEADER, mine)).andExpect(status().isOk()).andReturn().getResponse()
                .getContentAsString(java.nio.charset.StandardCharsets.UTF_8);
        assertThat(csv).contains("Verdi").contains("2026-06-30");

        // Ceasing twice, or with an unknown reason, is refused.
        mockMvc.perform(post("/api/v1/memberships/{id}/cease", membership.getId()).header(AssociationScope.HEADER, mine)
                .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"RESIGNED\"}")).andExpect(status().isBadRequest());
        // The register cannot be rewritten.
        org.assertj.core.api.Assertions.assertThatThrownBy(() -> jdbc.update("DELETE FROM membership_register"))
                .hasMessageContaining("append-only");
    }

    private DataReviewItem item(String kind, String type, Long entityId, Long relatedId) {
        DataReviewItem item = new DataReviewItem();
        item.setKind(kind);
        item.setEntityType(type);
        item.setEntityId(entityId);
        item.setRelatedId(relatedId);
        item.setSource("TEST");
        return reviews.saveAndFlush(item);
    }

    @Test
    void legacyMemberIsCompletedThroughTheGuidedStepWithMergeOnlyAsFallback() throws Exception {
        User carla = person("Carla", "Neri", null, null);
        DataReviewItem step = item("PERSON_WITHOUT_MEMBERSHIP", "User", carla.getId(), null);

        JsonNode open = json(mockMvc.perform(get("/api/v1/data-review").header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk()));
        JsonNode view = null;
        for (JsonNode node : open) {
            if (node.get("id").asLong() == step.getId()) view = node;
        }
        assertThat(view).isNotNull();
        assertThat(view.get("actions").toString()).contains("COMPLETE").doesNotContain("MERGE");
        assertThat(view.get("fallbackActions").toString()).contains("MERGE");
        assertThat(view.get("person").get("last_name").asText()).isEqualTo("Neri");

        String code = taxCode();
        String body = objectMapper.writeValueAsString(Map.of("action", "COMPLETE",
                "person", Map.of("tax_code", code.toLowerCase()),
                "membership", Map.of("status", "ACTIVE", "joinDate", "2023-09-01", "cardNumber", "2023-07")));
        mockMvc.perform(post("/api/v1/data-review/{id}/resolve", step.getId()).header(AssociationScope.HEADER, mine)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isOk());

        assertThat(users.findById(carla.getId()).orElseThrow().getTaxCode()).isEqualTo(code);
        UserAssociation membership = memberships.findByUserIdAndAssociationId(carla.getId(), mine).orElseThrow();
        assertThat(membership.getJoinDate()).isEqualTo(LocalDate.of(2023, 9, 1));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM membership_register WHERE user_association_id = ? AND event = 'ADMISSION'",
                Integer.class, membership.getId())).isEqualTo(1);
        assertThat(reviews.findById(step.getId()).orElseThrow().getStatus()).isEqualTo("RESOLVED");
        // A resolved step cannot be applied twice.
        mockMvc.perform(post("/api/v1/data-review/{id}/resolve", step.getId()).header(AssociationScope.HEADER, mine)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isBadRequest());
    }

    @Test
    void differentPeopleStayApartAndTheMergeFallbackMovesEverything() throws Exception {
        User first = person("Dario", "Gialli", taxCode(), "dario@example.invalid");
        User second = person("Dario", "Gialli", null, "dario@example.invalid");
        DataReviewItem distinct = item("POSSIBLE_DUPLICATE_PERSON", "User", first.getId(), second.getId());
        mockMvc.perform(post("/api/v1/data-review/{id}/resolve", distinct.getId()).header(AssociationScope.HEADER, mine)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"action\":\"DISTINCT\"}"))
                .andExpect(status().isOk());
        assertThat(users.findById(second.getId())).isPresent();

        // Later the user finds out they are one person: the fallback merges them.
        enrol(second, mine, LocalDate.of(2022, 1, 1));
        jdbc.update("INSERT INTO member_consents (user_id, association_id, consent_type, granted) VALUES (?, ?, 'PRIVACY', 1)",
                second.getId(), mine);
        DataReviewItem duplicate = item("POSSIBLE_DUPLICATE_PERSON", "User", first.getId(), second.getId());
        mockMvc.perform(post("/api/v1/data-review/{id}/resolve", duplicate.getId()).header(AssociationScope.HEADER, mine)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"MERGE\",\"targetUserId\":" + first.getId() + "}"))
                .andExpect(status().isOk());

        assertThat(users.findById(second.getId())).isEmpty();
        assertThat(memberships.findByUserIdAndAssociationId(first.getId(), mine)).isPresent();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM member_consents WHERE user_id = ?", Integer.class, first.getId())).isEqualTo(1);
        List<Map<String, Object>> merges = jdbc.queryForList("SELECT survivor_user_id, merged_user_id, snapshot FROM person_merges"
                + " WHERE merged_user_id = ?", second.getId());
        assertThat(merges).hasSize(1);
        assertThat(merges.get(0).get("snapshot").toString()).contains("dario@example.invalid");
    }

    @Test
    void mergeIsRefusedForDifferentTaxCodes() throws Exception {
        User first = person("Elsa", "Blu", taxCode(), null);
        User second = person("Elsa", "Blu", taxCode(), null);
        DataReviewItem duplicate = item("POSSIBLE_DUPLICATE_PERSON", "User", first.getId(), second.getId());
        mockMvc.perform(post("/api/v1/data-review/{id}/resolve", duplicate.getId()).header(AssociationScope.HEADER, mine)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"action\":\"MERGE\",\"targetUserId\":" + first.getId() + "}"))
                .andExpect(status().isBadRequest());
        assertThat(users.findById(second.getId())).isPresent();
        assertThat(reviews.findById(duplicate.getId()).orElseThrow().getStatus()).isEqualTo("OPEN");
    }

    @Test
    void xlsxTemplateDownloadsAndAFilledWorkbookImportsMembersAndThePastOnes() throws Exception {
        byte[] template = mockMvc.perform(get("/api/v1/data/members/template").param("format", "xlsx")
                        .param("associationId", mine.toString()).header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();
        assertThat(template[0]).isEqualTo((byte) 'P');

        // A filled workbook: the export format of another association is the same as the template's.
        User fiona = person("Fiona", "Rosa", taxCode(), null);
        UserAssociation left = enrol(fiona, other, LocalDate.of(2020, 5, 5));
        membershipService.cease(left.getId(), "RESIGNED", LocalDate.of(2024, 12, 31), "Dimissioni");
        byte[] export = mockMvc.perform(get("/api/v1/data/members/export").param("format", "xlsx")
                        .param("associationId", other.toString()).header(AssociationScope.HEADER, other))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray();

        mockMvc.perform(multipart("/api/v1/data/members/import").file(new MockMultipartFile("file", "soci.xlsx",
                        "application/octet-stream", export)).param("associationId", mine.toString())
                        .header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk());

        UserAssociation imported = memberships.findByUserIdAndAssociationId(fiona.getId(), mine).orElseThrow();
        assertThat(imported.getStatus()).isEqualTo("RESIGNED");
        assertThat(imported.getExitDate()).isEqualTo(LocalDate.of(2024, 12, 31));
        assertThat(jdbc.queryForList("SELECT event FROM membership_register WHERE user_association_id = ? ORDER BY id",
                String.class, imported.getId())).containsExactly("ADMISSION", "EXIT");
    }
}
