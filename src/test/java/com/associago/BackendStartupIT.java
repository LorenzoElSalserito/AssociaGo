package com.associago;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import java.io.File;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@ActiveProfiles("desktop")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class BackendStartupIT {

    private static final Path DATA_PATH;

    static {
        File tmp = new File(
            System.getProperty("java.io.tmpdir"),
            "associago-startup-it-" + UUID.randomUUID()
        );
        // noinspection ResultOfMethodCallIgnored
        tmp.mkdirs();
        DATA_PATH = tmp.toPath();
        System.setProperty("associago.data.path", DATA_PATH.toString());
    }

    @LocalServerPort
    private int port;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void writesIpv4ConnectionInfoAndHealthIsReachable() throws Exception {
        Path connectionFile = DATA_PATH.resolve("config").resolve("connection.json");
        JsonNode json = readConnectionJson(connectionFile);

        assertThat(json.path("schemaVersion").asInt()).isEqualTo(1);
        assertThat(json.path("protocol").asText()).isEqualTo("http");
        assertThat(json.path("host").asText()).isEqualTo("127.0.0.1");
        assertThat(json.path("port").asInt()).isEqualTo(port);
        assertThat(json.path("baseUrl").asText()).isEqualTo("http://127.0.0.1:" + port);
        assertThat(json.path("apiBaseUrl").asText()).isEqualTo("http://127.0.0.1:" + port + "/api");
        assertThat(json.path("healthUrl").asText()).isEqualTo("http://127.0.0.1:" + port + "/actuator/health");

        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create(json.path("healthUrl").asText()))
            .timeout(Duration.ofSeconds(5))
            .GET()
            .build();

        HttpResponse<String> response = HttpClient.newHttpClient()
            .send(request, HttpResponse.BodyHandlers.ofString());

        assertThat(response.statusCode()).isBetween(200, 599);
        assertThat(response.body()).contains("status");

        // ADR-014: per-launch token, owner-only file, API closed without it.
        String token = json.path("apiToken").asText();
        assertThat(token).hasSizeGreaterThanOrEqualTo(43);
        if (Files.getFileStore(connectionFile).supportsFileAttributeView("posix")) {
            assertThat(java.nio.file.attribute.PosixFilePermissions.toString(Files.getPosixFilePermissions(connectionFile)))
                .isEqualTo("rw-------");
        }
        // B-15: the sign-in list of associations needs only the token; the rest of the API also wants a session.
        URI api = URI.create(json.path("apiBaseUrl").asText() + "/auth/associations");
        HttpClient client = HttpClient.newHttpClient();
        assertThat(client.send(HttpRequest.newBuilder(api).GET().build(), HttpResponse.BodyHandlers.discarding()).statusCode())
            .isEqualTo(401);
        assertThat(client.send(HttpRequest.newBuilder(api).header("X-AssociaGo-Token", token).GET().build(),
            HttpResponse.BodyHandlers.discarding()).statusCode()).isEqualTo(200);
    }

    /** ADR-020: the AI assistants' server reads where the backend is from a file with no secret in it. */
    @Test
    void theAssistantsServerFindsTheBackendWithoutSecrets() throws Exception {
        Path file = DATA_PATH.resolve("config").resolve("local-api.json");
        JsonNode json = readConnectionJson(file);
        java.util.List<String> names = new java.util.ArrayList<>();
        json.fieldNames().forEachRemaining(names::add);
        assertThat(names).containsExactlyInAnyOrder("schema", "port", "pid");
        assertThat(json.path("port").asInt()).isEqualTo(port);
        assertThat(json.path("pid").asLong()).isEqualTo(ProcessHandle.current().pid());
        if (Files.getFileStore(file).supportsFileAttributeView("posix")) {
            assertThat(java.nio.file.attribute.PosixFilePermissions.toString(Files.getPosixFilePermissions(file)))
                .isEqualTo("rw-------");
        }
        URI api = URI.create("http://127.0.0.1:" + json.path("port").asInt() + "/api/local/v1/session");
        assertThat(HttpClient.newHttpClient().send(HttpRequest.newBuilder(api).GET().build(),
            HttpResponse.BodyHandlers.discarding()).statusCode()).isEqualTo(401);
    }

    private JsonNode readConnectionJson(Path connectionFile) throws Exception {
        long deadline = System.nanoTime() + Duration.ofSeconds(10).toNanos();
        while (System.nanoTime() < deadline) {
            if (Files.exists(connectionFile)) {
                return objectMapper.readTree(connectionFile.toFile());
            }
            Thread.sleep(100);
        }

        throw new AssertionError("connection.json was not written at " + connectionFile);
    }
}
