package com.associago.config;

import com.associago.security.ApiTokenService;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;

/** ADR-020 §5: when the app closes, the file that says where its backend answers goes with it. */
class PortWriterTests {

    @Test
    void theClosingAppRemovesOnlyItsOwnPortFile(@TempDir Path data) throws Exception {
        PortWriter writer = new PortWriter(new ObjectMapper(), new ApiTokenService());
        ReflectionTestUtils.setField(writer, "dataPath", data.toString());
        Path file = Files.createDirectories(data.resolve("config")).resolve("local-api.json");
        writer.removeLocalApiJson();

        Files.writeString(file, "{\"schema\":1,\"port\":1,\"pid\":1}");
        writer.removeLocalApiJson();
        assertThat(file).exists();

        Files.writeString(file, "{\"schema\":1,\"port\":1,\"pid\":" + ProcessHandle.current().pid() + "}");
        writer.removeLocalApiJson();
        assertThat(file).doesNotExist();
    }
}
