package com.associago.security;

import java.io.File;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * The remote sync was simulated (it reported success without syncing) and its
 * config endpoint returned the remote database password. Until a real sync
 * exists (ADR-003), the endpoints must not exist.
 */
@SpringBootTest
@AutoConfigureMockMvc
class SyncEndpointsDisabledTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Test
    void syncConfigIsNotExposed() throws Exception {
        mockMvc.perform(get("/api/v1/sync/config"))
                .andExpect(status().isNotFound())
                .andExpect(content().string(not(containsString("remotePassword"))));
    }

    @Test
    void simulatedSyncRunIsGone() throws Exception {
        mockMvc.perform(post("/api/v1/sync/run")).andExpect(status().isNotFound());
    }

    @Test
    void arbitraryRemoteConnectionTestIsGone() throws Exception {
        mockMvc.perform(post("/api/v1/sync/test-connection")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remoteHost\":\"example.org\",\"remoteDbName\":\"x\"}"))
                .andExpect(status().isNotFound());
    }
}
