package com.associago.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermission;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** ADR-014: the desktop API answers only to callers holding the per-launch token. */
@SpringBootTest
class ApiTokenSecurityTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ApiTokenService tokens;

    @Autowired
    private com.associago.security.account.AccountSessions sessions;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
    }

    @Test
    void apiWithoutTokenIsRejected() throws Exception {
        mockMvc.perform(get("/api/associations"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void shutdownWithoutTokenIsRejected() throws Exception {
        // TRD-ARC-052: only the desktop app, holding the token, can stop the backend.
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/system/shutdown"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void apiWithWrongTokenIsRejected() throws Exception {
        mockMvc.perform(get("/api/associations").header(ApiTokenService.HEADER, "wrong"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void apiWithTokenIsServed() throws Exception {
        // B-15: past the token, the API also wants a signed-in account.
        String session = sessions.open(new com.associago.security.account.AccountPrincipal(null, null, "test-admin",
                "Test administrator", com.associago.security.account.AccountRole.ADMIN));
        mockMvc.perform(get("/api/associations").header(ApiTokenService.HEADER, tokens.token())
                        .header(com.associago.security.account.AccountSessions.HEADER, session))
                .andExpect(status().isOk());
    }

    @Test
    void healthProbeStaysOpen() throws Exception {
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    void foreignWebPagesAreRefusedByCors() throws Exception {
        mockMvc.perform(get("/api/associations")
                        .header(ApiTokenService.HEADER, tokens.token())
                        .header("Origin", "https://evil.example"))
                .andExpect(status().isForbidden());
    }

    @Test
    void appPagesPassThePreflight() throws Exception {
        mockMvc.perform(options("/api/associations")
                        .header("Origin", "null")
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "x-associago-token,content-type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "null"));
    }

    @Test
    void tokenIsPublishedOnlyInTheOwnerOnlyConnectionFile(@Value("${associago.data.path}") String dataPath) throws Exception {
        // PortWriter runs on ApplicationReadyEvent only with a real web server;
        // the MockMvc context has none, so the file is checked in the e2e suites.
        assertThat(tokens.token()).hasSizeGreaterThanOrEqualTo(43);
        assertThat(tokens.matches(tokens.token())).isTrue();
        assertThat(tokens.matches(null)).isFalse();
        Path config = Path.of(dataPath, "config", "connection.json");
        if (Files.exists(config) && Files.getFileStore(config).supportsFileAttributeView("posix")) {
            assertThat(Files.getPosixFilePermissions(config))
                    .doesNotContain(PosixFilePermission.GROUP_READ, PosixFilePermission.OTHERS_READ);
        }
    }
}
