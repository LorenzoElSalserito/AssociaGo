package com.associago.shared.tenant;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.io.File;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** S-05 / B-08: lists answer only for the association of the request, never globally. */
@SpringBootTest
@AutoConfigureMockMvc
class AssociationScopeIsolationTests {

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

    private Long mine;
    private Long other;

    private Long newAssociation(String name) {
        Association a = new Association();
        String slug = "scope-" + UUID.randomUUID();
        a.setName(name);
        a.setSlug(slug);
        a.setEmail(slug + "@example.org");
        a.setPassword("secret-password");
        a.setType("APS");
        a.setTaxCode("12345678901");
        return associationService.create(a).getId();
    }

    private static Map<String, Object> payload(String endpoint, Long associationId, String label) {
        Map<String, Object> body = new HashMap<>(Map.of("associationId", associationId));
        switch (endpoint) {
            case "/api/v1/events" -> body.putAll(Map.of("name", label, "type", "SOCIAL",
                    "startDatetime", "2027-11-20T18:00:00", "status", "PLANNED"));
            case "/api/v1/assemblies" -> body.putAll(Map.of("title", label, "date", "2027-11-21T18:00:00",
                    "type", "ORDINARY", "status", "PLANNED"));
            case "/api/v1/inventory" -> body.putAll(Map.of("name", label, "inventoryCode", "INV-" + UUID.randomUUID(),
                    "quantity", 1, "status", "AVAILABLE", "condition", "GOOD", "currentValue", 10));
            case "/api/v1/finance/transactions" -> body.putAll(Map.of("date", "2026-10-16", "amount", 5,
                    "type", "INCOME", "description", label));
            default -> throw new IllegalArgumentException(endpoint);
        }
        return body;
    }

    @BeforeEach
    void setUp() {
        mine = newAssociation("Ente mio");
        other = newAssociation("Ente altrui");
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/v1/events", "/api/v1/assemblies", "/api/v1/inventory", "/api/v1/finance/transactions"})
    void listShowsOnlyTheActiveAssociation(String endpoint) throws Exception {
        for (Long id : new Long[]{mine, other}) {
            mockMvc.perform(post(endpoint).contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(payload(endpoint, id, "row-" + id))))
                    .andExpect(status().is2xxSuccessful());
        }

        mockMvc.perform(get(endpoint).header(AssociationScope.HEADER, mine))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].associationId", everyItem(is(mine.intValue()))))
                .andExpect(jsonPath("$[*].associationId", hasItem(mine.intValue())))
                .andExpect(jsonPath("$[*].associationId", not(hasItem(other.intValue()))));
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/v1/events", "/api/v1/assemblies", "/api/v1/inventory", "/api/v1/finance/transactions"})
    void listWithoutAssociationIsRefused(String endpoint) throws Exception {
        mockMvc.perform(get(endpoint)).andExpect(status().isBadRequest());
    }

    private long create(String endpoint, Long associationId) throws Exception {
        String json = mockMvc.perform(post(endpoint).contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload(endpoint, associationId, "guarded"))))
                .andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString();
        return objectMapper.readTree(json).get("id").asLong();
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/v1/events", "/api/v1/assemblies", "/api/v1/inventory"})
    void rowsOfAnotherAssociationAreNotFound(String endpoint) throws Exception {
        long id = create(endpoint, other);
        String body = objectMapper.writeValueAsString(payload(endpoint, other, "changed"));

        mockMvc.perform(get(endpoint + "/{id}", id).header(AssociationScope.HEADER, mine)).andExpect(status().isNotFound());
        mockMvc.perform(put(endpoint + "/{id}", id).header(AssociationScope.HEADER, mine)
                .contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isNotFound());
        mockMvc.perform(delete(endpoint + "/{id}", id).header(AssociationScope.HEADER, mine)).andExpect(status().isNotFound());

        // Still there, and its own association reads it.
        mockMvc.perform(get(endpoint + "/{id}", id).header(AssociationScope.HEADER, other)).andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/api/v1/events", "/api/v1/inventory", "/api/v1/finance/transactions"})
    void creatingForAnotherAssociationIsRefused(String endpoint) throws Exception {
        mockMvc.perform(post(endpoint).header(AssociationScope.HEADER, mine).contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload(endpoint, other, "intruder"))))
                .andExpect(status().isNotFound());
        mockMvc.perform(get(endpoint).header(AssociationScope.HEADER, other))
                .andExpect(jsonPath("$[*].associationId", not(hasItem(mine.intValue()))));
    }
}
