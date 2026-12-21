package com.associago.association;

import com.associago.association.repository.AssociationRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import java.io.File;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** S-03 / B-11: deleting an association archives it; its data stay and it can be restored. */
@SpringBootTest
@AutoConfigureMockMvc
class AssociationArchiveTests {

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
    @Autowired private AssociationRepository associationRepository;
    @Autowired private JdbcTemplate jdbc;

    private Association association;

    @BeforeEach
    void setUp() {
        Association a = new Association();
        String slug = "archive-" + UUID.randomUUID();
        a.setName("Circolo da archiviare");
        a.setSlug(slug);
        a.setEmail(slug + "@example.org");
        a.setPassword("secret-password");
        a.setType("APS");
        a.setTaxCode("12345678901");
        association = associationService.create(a);
        // A location used to make the delete fail with a foreign-key error (NO ACTION).
        jdbc.update("INSERT INTO association_locations (association_id, location_type, name) VALUES (?, 'LEGAL', 'Sede')",
                association.getId());
    }

    // Tests share one database: leave nothing that would block other classes' cleanup.
    @AfterEach
    void tearDown() {
        jdbc.update("DELETE FROM association_locations WHERE association_id = ?", association.getId());
        associationRepository.deleteById(association.getId());
    }

    @Test
    void deleteArchivesAndKeepsTheData() throws Exception {
        mockMvc.perform(delete("/api/associations/{id}", association.getId())).andExpect(status().isNoContent());

        Association archived = associationRepository.findById(association.getId()).orElseThrow();
        assertThat(archived.isArchived()).isTrue();
        assertThat(archived.isActive()).isFalse();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM association_locations WHERE association_id = ?",
                Integer.class, association.getId())).isEqualTo(1);

        mockMvc.perform(get("/api/associations"))
                .andExpect(jsonPath("$[*].id", not(hasItem(association.getId().intValue()))));
        mockMvc.perform(get("/api/associations").param("includeArchived", "true"))
                .andExpect(jsonPath("$[*].id", hasItem(association.getId().intValue())));
    }

    @Test
    void archivedAssociationCannotBeOpenedUntilRestored() throws Exception {
        associationService.delete(association.getId());
        String login = objectMapper.writeValueAsString(Map.of("associationId", association.getId(), "password", "secret-password"));

        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/associations/{id}/restore", association.getId())).andExpect(status().isOk());
        assertThat(associationRepository.findById(association.getId()).orElseThrow().isArchived()).isFalse();
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(login))
                .andExpect(status().isOk());
    }

    @Test
    void unknownAssociationIsNotFound() throws Exception {
        mockMvc.perform(delete("/api/associations/{id}", 999_999)).andExpect(status().isNotFound());
    }
}
