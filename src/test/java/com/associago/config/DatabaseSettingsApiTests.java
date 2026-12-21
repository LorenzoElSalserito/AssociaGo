package com.associago.config;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.io.File;
import java.util.UUID;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** B-24: database settings go through DatabaseSettingsService; secrets and JDBC details never reach the renderer. */
@SpringBootTest
@AutoConfigureMockMvc
class DatabaseSettingsApiTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired private MockMvc mockMvc;

    @Test
    void settingsNeverReturnThePassword() throws Exception {
        mockMvc.perform(get("/api/v1/database"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dbPassword").value(""))
                .andExpect(jsonPath("$.activeType").value("sqlite"));
    }

    @Test
    void failedProbeHidesTheJdbcUrlAndCredentials() throws Exception {
        String body = "{\"dbType\":\"MARIADB\",\"dbHost\":\"127.0.0.1\",\"dbPort\":\"1\","
                + "\"dbName\":\"nodb\",\"dbUser\":\"someone\",\"dbPassword\":\"top-secret\"}";
        mockMvc.perform(post("/api/v1/database/test").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isBadRequest())
                .andExpect(content().string(not(containsString("jdbc:"))))
                .andExpect(content().string(not(containsString("top-secret"))))
                .andExpect(content().string(not(containsString("someone"))));
    }

    @Test
    void unsupportedTypeIsRefusedWithoutSaving() throws Exception {
        mockMvc.perform(post("/api/v1/database").contentType(MediaType.APPLICATION_JSON).content("{\"dbType\":\"ORACLE\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }
}
