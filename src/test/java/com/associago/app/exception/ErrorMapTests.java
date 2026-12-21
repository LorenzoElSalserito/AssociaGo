package com.associago.app.exception;

import com.associago.shared.i18n.LocalizedException;
import java.io.File;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.context.request.ServletWebRequest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Every error answer carries a stable code and a message in the request language; technical text
 * travels only in "detail" (DESIGN_BRIEF §8.4, TRD-A11Y-009). The renderer shows the message and
 * keeps the detail folded.
 */
@SpringBootTest
@AutoConfigureMockMvc
class ErrorMapTests {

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

    @Autowired
    private GlobalExceptionHandler handler;

    @Test
    void aMissingRecordIsATranslatedNotFoundAndNoLongerAnInternalError() throws Exception {
        mockMvc.perform(get("/api/v1/budgets/987654321").header("Accept-Language", "en"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("error.notFound"))
                .andExpect(jsonPath("$.message").value("Resource not found."));
        mockMvc.perform(get("/api/v1/budgets/987654321").header("Accept-Language", "de"))
                .andExpect(jsonPath("$.message").value("Ressource nicht gefunden."));
    }

    @Test
    void malformedRequestsAreTheClientsErrorWithTheTechnicalTextOnlyAsDetail() throws Exception {
        mockMvc.perform(get("/api/v1/budgets/not-a-number").header("Accept-Language", "en"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("error.badRequest"))
                .andExpect(jsonPath("$.message").value("The request is not valid. Check the data and try again."))
                .andExpect(jsonPath("$.detail").isNotEmpty());
        mockMvc.perform(get("/api/v1/budgets").header("Accept-Language", "en"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("error.badRequest"))
                .andExpect(jsonPath("$.detail").value(org.hamcrest.Matchers.containsString("associationId")));
        mockMvc.perform(patch("/api/v1/budgets/1").header("Accept-Language", "de"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.code").value("error.methodNotAllowed"))
                .andExpect(jsonPath("$.message").value("Diese Aktion ist für dieses Element nicht verfügbar."));
    }

    @Test
    void eachKindOfRefusalKeepsItsCode() {
        LocaleContextHolder.setLocale(java.util.Locale.ITALIAN);
        try {
            Map<String, Object> localized = body(handler.handleIllegalArgument(
                    new LocalizedException("error.fiscal.yearClosed", 2025), request()));
            assertThat(localized).containsEntry("code", "error.fiscal.yearClosed")
                    .containsEntry("message", "L'esercizio 2025 è già chiuso.").doesNotContainKey("detail");

            // Codes the renderer translates itself (assembly votes) pass through unchanged.
            Map<String, Object> coded = body(handler.handleIllegalArgument(
                    new IllegalArgumentException("MOTION_VOTES_NEGATIVE"), request()));
            assertThat(coded).containsEntry("code", "MOTION_VOTES_NEGATIVE").containsEntry("message", "MOTION_VOTES_NEGATIVE");

            // Any other text is technical: a generic message in the user's language, the text as detail.
            Map<String, Object> raw = body(handler.handleIllegalArgument(
                    new IllegalArgumentException("No enum constant Foo.BAR"), request()));
            assertThat(raw).containsEntry("code", "error.badRequest")
                    .containsEntry("message", "La richiesta non è valida. Controlla i dati e riprova.")
                    .containsEntry("detail", "No enum constant Foo.BAR");

            Map<String, Object> missing = body(handler.handleEntityNotFound(
                    new jakarta.persistence.EntityNotFoundException("Event not found"), request()));
            assertThat(missing).containsEntry("code", "error.notFound").containsEntry("message", "Risorsa non trovata.");
            Map<String, Object> missingCoded = body(handler.handleEntityNotFound(
                    new jakarta.persistence.EntityNotFoundException("PARTICIPANT_NOT_FOUND"), request()));
            assertThat(missingCoded).containsEntry("code", "PARTICIPANT_NOT_FOUND");

            Map<String, Object> internal = body(handler.handleAllExceptions(new IllegalStateException("boom"), request()));
            assertThat(internal).containsEntry("code", "error.internal").doesNotContainKey("detail");
            assertThat(internal.get("message")).isNotEqualTo("boom");
        } finally {
            LocaleContextHolder.resetLocaleContext();
        }
    }

    private static ServletWebRequest request() {
        return new ServletWebRequest(new MockHttpServletRequest("GET", "/api/v1/test"));
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> body(ResponseEntity<Object> response) {
        return (Map<String, Object>) response.getBody();
    }
}
