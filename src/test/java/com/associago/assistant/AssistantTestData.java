package com.associago.assistant;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/**
 * A database of their own for the tests of the assistants: they fill every table, and tests of the common database
 * delete every association, which records that outlive it (assemblies, consents, budgets) would stop.
 */
@SpringBootTest
@AutoConfigureMockMvc
abstract class AssistantTestData {

    // The log starts before the folder below is known, and reads this one; the other tests keep it as their own.
    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    private static Path folder;

    @DynamicPropertySource
    static void ownFolder(DynamicPropertyRegistry registry) throws IOException {
        if (folder == null) {
            folder = Files.createTempDirectory("associago-test-assistants-");
        }
        registry.add("associago.data.path", folder::toString);
    }
}
