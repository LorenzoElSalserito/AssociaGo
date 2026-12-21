package com.associago.document;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.finance.Transaction;
import com.associago.finance.TransactionType;
import com.associago.finance.repository.TransactionRepository;
import java.io.File;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** TRD-PDF-002…006: every export is numbered, named by the backend, fingerprinted and recognisable later. */
@SpringBootTest
@AutoConfigureMockMvc
class DocumentExportTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associationService;
    @Autowired private TransactionRepository transactions;
    @Autowired private DocumentExportRepository register;

    private Long mine;
    private Long other;
    private Transaction receipt;

    @BeforeEach
    void setUp() {
        mine = association("Circolo Aurora");
        other = association("Ente altrui");
        Transaction transaction = new Transaction();
        transaction.setAssociationId(mine);
        transaction.setDate(LocalDate.of(2026, 10, 16));
        transaction.setAmount(new BigDecimal("15.00"));
        transaction.setType(TransactionType.INCOME);
        transaction.setDescription("Quota sociale");
        receipt = transactions.save(transaction);
    }

    @Test
    void anExportIsNumberedNamedAndFingerprinted() throws Exception {
        MockHttpServletResponse response = mockMvc.perform(get("/api/v1/reports/finance/transactions/{id}/receipt", receipt.getId())
                        .header("X-Association-Id", mine).header(HttpHeaders.ACCEPT_LANGUAGE, "it"))
                .andExpect(status().isOk()).andReturn().getResponse();

        byte[] pdf = response.getContentAsByteArray();
        String sha256 = response.getHeader(DocumentExportService.SHA256_HEADER);
        assertThat(sha256).isEqualTo(DocumentExportService.sha256(pdf));
        assertThat(response.getHeader(HttpHeaders.CONTENT_DISPOSITION))
                .matches("attachment; filename=\"ricevuta_" + receipt.getId() + "_\\d{8}_\\d{6}\\.pdf\"");

        DocumentExport row = register.findByAssociationIdAndSha256(mine, sha256).get(0);
        assertThat(row.getDocumentType()).isEqualTo("RECEIPT");
        assertThat(row.getFormat()).isEqualTo("pdf");
        assertThat(row.getSizeBytes()).isEqualTo(pdf.length);
        try (var document = Loader.loadPDF(pdf)) {
            assertThat(new PDFTextStripper().getText(document)).contains(
                    "Documento n. " + row.getNumber(), "Generato il",
                    "AssociaGo può commettere errori", "Pagina 1 di 1");
        }

        mockMvc.perform(get("/api/v1/documents/verify").param("sha256", sha256.toUpperCase()).header("X-Association-Id", mine))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(row.getId().intValue()));
        mockMvc.perform(get("/api/v1/documents/verify").param("sha256", sha256).header("X-Association-Id", other))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        mockMvc.perform(get("/api/v1/documents/exports").header("X-Association-Id", mine))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].fileName").value(row.getFileName()));
    }

    @Test
    void aDocumentOfAnotherAssociationIsNeitherMadeNorRegistered() throws Exception {
        long before = register.count();

        mockMvc.perform(get("/api/v1/reports/finance/transactions/{id}/receipt", receipt.getId()).header("X-Association-Id", other))
                .andExpect(status().is4xxClientError());
        mockMvc.perform(get("/api/v1/reports/finance/transactions/{id}/receipt", receipt.getId()))
                .andExpect(status().is4xxClientError());
        mockMvc.perform(get("/api/v1/reports/finance/year/2026/xlsx").header("X-Association-Id", Long.MAX_VALUE))
                .andExpect(status().is4xxClientError());

        assertThat(register.count()).isEqualTo(before);
    }

    @Test
    void spreadsheetsAreRegisteredInTheLanguageOfTheRequest() throws Exception {
        MockHttpServletResponse response = mockMvc.perform(get("/api/v1/reports/finance/year/2026/xlsx")
                        .header("X-Association-Id", mine).header(HttpHeaders.ACCEPT_LANGUAGE, "pl"))
                .andExpect(status().isOk()).andReturn().getResponse();

        assertThat(response.getContentType()).isEqualTo(DocumentExportService.XLSX.toString());
        assertThat(response.getHeader(HttpHeaders.CONTENT_DISPOSITION)).matches("attachment; filename=\"operacje_2026_\\d{8}_\\d{6}\\.xlsx\"");
    }

    @Test
    void fileNamesAreSafeOnEverySystem() {
        assertThat(DocumentExportService.slug("Assemblea ordinaria: 12/12 «bilancio» — Łódź")).isEqualTo("assemblea-ordinaria-12-12-bilancio-lodz");
        assertThat(DocumentExportService.slug(null)).isEmpty();
        assertThat(DocumentExportService.slug("x".repeat(80))).hasSize(60);
        assertThat(DocumentExportService.extension(MediaType.parseMediaType("text/csv;charset=UTF-8"))).isEqualTo("csv");
        assertThat(DocumentExportService.extension(DocumentExportService.XLSX)).isEqualTo("xlsx");
        assertThat(DocumentExportService.extension(MediaType.APPLICATION_PDF)).isEqualTo("pdf");
    }

    private Long association(String name) {
        Association association = new Association();
        String slug = "doc-" + UUID.randomUUID();
        association.setName(name);
        association.setSlug(slug);
        association.setEmail(slug + "@example.org");
        association.setPassword("secret-password");
        association.setType("APS");
        return associationService.create(association).getId();
    }
}
