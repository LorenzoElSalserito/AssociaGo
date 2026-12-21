package com.associago.compliance;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.File;
import java.time.LocalDate;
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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** TRD-CMP-008: requests about personal data, their deadlines and outcomes, only for the active association. */
@SpringBootTest
@AutoConfigureMockMvc
class DataSubjectRequestTests {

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
    @Autowired private AuditLogRepository audit;
    private final ObjectMapper json = new ObjectMapper();

    private Long mine;
    private Long other;

    @BeforeEach
    void setUp() {
        mine = association("Circolo Aurora");
        other = association("Ente altrui");
    }

    @Test
    void aRequestIsDueInAMonthAndCanBeExtendedOnceWithAReason() throws Exception {
        LocalDate received = LocalDate.now().minusDays(3);
        JsonNode created = body(send(post(PATH), mine, "{\"subjectName\":\" Maria Rossi \",\"requestType\":\"ACCESS\","
                + "\"details\":\"Copia dei dati\",\"receivedOn\":\"" + received + "\"}").andExpect(status().isOk()));
        long id = created.get("id").asLong();
        assertThat(created.get("subjectName").asText()).isEqualTo("Maria Rossi");
        assertThat(created.get("status").asText()).isEqualTo("OPEN");
        assertThat(created.get("dueOn").asText()).isEqualTo(received.plusMonths(1).toString());

        mockMvc.perform(get(PATH).header("X-Association-Id", mine))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(id));
        mockMvc.perform(get(PATH).header("X-Association-Id", other))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));

        send(post(PATH + "/{id}/extend", id), mine, "{\"reason\":\" \"}").andExpect(status().isBadRequest());
        send(post(PATH + "/{id}/extend", id), other, "{\"reason\":\"Molte richieste\"}").andExpect(status().is4xxClientError());
        JsonNode extended = body(send(post(PATH + "/{id}/extend", id), mine, "{\"reason\":\"Molte richieste\"}")
                .andExpect(status().isOk()));
        assertThat(extended.get("status").asText()).isEqualTo("EXTENDED");
        assertThat(extended.get("dueOn").asText()).isEqualTo(received.plusMonths(3).toString());
        send(post(PATH + "/{id}/extend", id), mine, "{\"reason\":\"Ancora\"}").andExpect(status().isBadRequest());

        assertThat(audit.findByEntityTypeAndEntityIdOrderByCreatedAtDesc("DataSubjectRequest", id))
                .isNotEmpty().allSatisfy(entry -> assertThat(entry.getArea()).isEqualTo("PRIVACY"));
    }

    @Test
    void aRequestEndsAnsweredOrRefusedWithWhatWasDone() throws Exception {
        long id = body(send(post(PATH), mine, "{\"subjectName\":\"Luca Bianchi\",\"requestType\":\"ERASURE\",\"receivedOn\":\""
                + LocalDate.now() + "\"}").andExpect(status().isOk())).get("id").asLong();

        send(post(PATH + "/{id}/close", id), mine, "{\"status\":\"COMPLETED\"}").andExpect(status().isBadRequest());
        send(post(PATH + "/{id}/close", id), mine, "{\"status\":\"OPEN\",\"outcome\":\"x\"}").andExpect(status().isBadRequest());
        send(post(PATH + "/{id}/close", id), mine, "{\"status\":\"COMPLETED\",\"outcome\":\"x\",\"closedOn\":\""
                + LocalDate.now().plusDays(1) + "\"}").andExpect(status().isBadRequest());
        send(post(PATH + "/{id}/close", id), other, "{\"status\":\"COMPLETED\",\"outcome\":\"x\"}").andExpect(status().is4xxClientError());

        JsonNode closed = body(send(post(PATH + "/{id}/close", id), mine,
                "{\"status\":\"REJECTED\",\"outcome\":\"Dati necessari per obbligo di legge (libro soci).\"}").andExpect(status().isOk()));
        assertThat(closed.get("status").asText()).isEqualTo("REJECTED");
        assertThat(closed.get("closedOn").asText()).isEqualTo(LocalDate.now().toString());
        send(post(PATH + "/{id}/close", id), mine, "{\"status\":\"COMPLETED\",\"outcome\":\"x\"}").andExpect(status().isBadRequest());
    }

    @Test
    void anIncompleteOrForeignRequestIsRefused() throws Exception {
        String today = LocalDate.now().toString();
        send(post(PATH), mine, "{\"subjectName\":\"  \",\"requestType\":\"ACCESS\",\"receivedOn\":\"" + today + "\"}")
                .andExpect(status().isBadRequest());
        send(post(PATH), mine, "{\"subjectName\":\"A\",\"requestType\":\"DELETE_ALL\",\"receivedOn\":\"" + today + "\"}")
                .andExpect(status().isBadRequest());
        send(post(PATH), mine, "{\"subjectName\":\"A\",\"requestType\":\"ACCESS\",\"receivedOn\":\"" + LocalDate.now().plusDays(1) + "\"}")
                .andExpect(status().isBadRequest());
        send(post(PATH), mine, "{\"subjectName\":\"A\",\"requestType\":\"ACCESS\",\"userId\":" + Long.MAX_VALUE + ",\"receivedOn\":\"" + today + "\"}")
                .andExpect(status().is4xxClientError());
        send(post(PATH), Long.MAX_VALUE, "{\"subjectName\":\"A\",\"requestType\":\"ACCESS\",\"receivedOn\":\"" + today + "\"}")
                .andExpect(status().is4xxClientError());
        mockMvc.perform(get(PATH)).andExpect(status().isBadRequest());
        mockMvc.perform(get(PATH).header("X-Association-Id", mine)).andExpect(jsonPath("$.length()").value(0));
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
        String slug = "dsr-" + UUID.randomUUID();
        association.setName(name);
        association.setSlug(slug);
        association.setEmail(slug + "@example.org");
        association.setPassword("secret-password");
        association.setType("APS");
        return associationService.create(association).getId();
    }
}
