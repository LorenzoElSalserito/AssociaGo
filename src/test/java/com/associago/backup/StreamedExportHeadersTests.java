package com.associago.backup;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.File;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * A streamed download commits its response on another thread. The security headers must already be
 * on the response when the request thread hands over, so no two threads ever write them at once.
 */
@SpringBootTest
@AutoConfigureMockMvc
class StreamedExportHeadersTests {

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
    void securityHeadersAreWrittenBeforeTheStreamStarts() throws Exception {
        MvcResult started = mockMvc.perform(get("/api/v1/backup/export"))
                .andExpect(request().asyncStarted()).andReturn();
        assertThat(started.getResponse().getHeader("X-Content-Type-Options")).isEqualTo("nosniff");
        assertThat(started.getResponse().getHeader("Cache-Control")).contains("no-store");
        MvcResult done = mockMvc.perform(asyncDispatch(started)).andExpect(status().isOk()).andReturn();
        assertThat(done.getResponse().getHeaders("X-Content-Type-Options")).containsExactly("nosniff");
    }

    @Test
    void repeatedExportsNeverFail() throws Exception {
        for (int i = 0; i < 25; i++) {
            MvcResult started = mockMvc.perform(get("/api/v1/backup/export"))
                    .andExpect(request().asyncStarted()).andReturn();
            mockMvc.perform(asyncDispatch(started)).andExpect(status().isOk());
        }
    }
}
