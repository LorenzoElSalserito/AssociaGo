package com.associago.transfer;

import com.associago.association.Association;
import com.associago.association.repository.AssociationRepository;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.review.DataReviewItem;
import com.associago.review.DataReviewRepository;
import com.associago.shared.i18n.Messages;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.dhatim.fastexcel.reader.ReadableWorkbook;
import org.dhatim.fastexcel.reader.Row;
import org.dhatim.fastexcel.reader.Sheet;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MemberTransferTests {
    final UserRepository users = mock(UserRepository.class);
    final UserAssociationRepository memberships = mock(UserAssociationRepository.class);
    final AssociationRepository associations = mock(AssociationRepository.class);
    final DataReviewRepository reviews = mock(DataReviewRepository.class);
    final MemberTransferService service = new MemberTransferService(users, memberships, associations,
            new ObjectMapper(), Messages.standalone(), reviews);

    private static MockMultipartFile file(String name, String type, byte[] content) {
        return new MockMultipartFile("file", name, type, content);
    }

    @Test
    void csvRoundTripPreservesQuotesUnicodeNewlinesAndNeutralizesFormulas() throws Exception {
        Map<String, String> row = new LinkedHashMap<>(service.example().getFirst());
        row.put("first_name", "Èlisa");
        row.put("notes", "=1+1\n\"test\"; testo");
        String csv = service.serialize(List.of(row), "csv");
        assertThat(csv).contains("'=1+1");
        assertThat(service.parse(file("data.csv", "text/csv", csv.getBytes(StandardCharsets.UTF_8))))
                .containsExactly(row);
    }

    @Test
    void jsonRoundTripAndSchemaValidation() throws Exception {
        List<Map<String, String>> rows = service.example();
        byte[] json = service.serialize(rows, "json").getBytes(StandardCharsets.UTF_8);
        assertThat(service.parse(file("data.json", "application/json", json))).isEqualTo(rows);
        assertThatThrownBy(() -> service.parse(file("bad.json", "application/json", "[]".getBytes())))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void invalidBatchNeverWritesAnyRows() {
        when(associations.findById(1L)).thenReturn(Optional.of(new Association()));
        Map<String, String> invalid = new LinkedHashMap<>(service.example().getFirst());
        invalid.put("first_name", "");
        assertThatThrownBy(() -> service.importRows(1L, List.of(service.example().getFirst(), invalid), false))
                .isInstanceOf(IllegalArgumentException.class);
        verify(users, never()).saveAndFlush(any());
        verify(memberships, never()).saveAndFlush(any());
    }

    @Test
    void previewSkipsDuplicateIdentitiesWithoutWriting() {
        when(associations.findById(1L)).thenReturn(Optional.of(new Association()));
        Map<String, Object> result = service.importRows(1L,
                List.of(service.example().getFirst(), service.example().getFirst()), true);
        assertThat(result.get("importedRows")).isEqualTo(1);
        assertThat(result.get("skippedRows")).isEqualTo(1);
        verify(users, never()).saveAndFlush(any());
        verify(memberships, never()).saveAndFlush(any());
    }

    @Test
    void xlsxTemplateHasEmptyMembersSheetExamplesAndInstructions() throws Exception {
        byte[] xlsx = service.serialize(service.example(), "xlsx", true);
        try (ReadableWorkbook book = new ReadableWorkbook(new ByteArrayInputStream(xlsx))) {
            List<String> names = book.getSheets().map(Sheet::getName).toList();
            assertThat(names).hasSize(3).startsWith("members", "examples");
            List<Row> examples = book.getSheets().filter(sheet -> sheet.getName().equals("examples"))
                    .findFirst().orElseThrow().read();
            assertThat(examples).hasSize(2 + service.examples().size());
        }
        // The examples sheet is never imported: an untouched template has no rows.
        MockMultipartFile empty = file("modello.xlsx", "application/octet-stream", xlsx);
        assertThatThrownBy(() -> service.parse(empty)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void xlsxExportRoundTripKeepsEveryField() throws Exception {
        List<Map<String, String>> rows = service.examples();
        byte[] xlsx = service.serialize(rows, "xlsx", false);
        assertThat(service.parse(file("soci.xlsx", "application/octet-stream", xlsx))).isEqualTo(rows);
    }

    @Test
    void odsTemplateHasEmptyMembersSheetExamplesAndInstructions() throws Exception {
        byte[] ods = service.serialize(service.example(), "ods", true);
        assertThat(new String(ods, 38, MemberSpreadsheetOds.MIME.length(), StandardCharsets.US_ASCII))
                .isEqualTo(MemberSpreadsheetOds.MIME);
        String content = odsContent(ods);
        assertThat(content).contains("table:name=\"members\"", "table:name=\"examples\"",
                "of:cell-content-is-in-list(&quot;ACTIVE&quot;");
        assertThat(content).contains("Mario", "Giulia", "Luca");
        // The examples sheet is never imported: an untouched template has no rows.
        MockMultipartFile empty = file("modello.ods", MemberSpreadsheetOds.MIME, ods);
        assertThatThrownBy(() -> service.parse(empty)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void odsExportRoundTripKeepsEveryField() throws Exception {
        List<Map<String, String>> rows = new java.util.ArrayList<>(service.examples());
        Map<String, String> tricky = new LinkedHashMap<>(rows.get(0));
        tricky.put("notes", "Riga uno\nRiga <due> & \"tre\"   spazi");
        rows.add(tricky);
        byte[] ods = service.serialize(rows, "ods", false);
        assertThat(service.parse(file("soci.ods", MemberSpreadsheetOds.MIME, ods))).isEqualTo(rows);
    }

    @Test
    void odsSavedByLibreOfficeReadsTypedDatesNumbersAndLines() throws Exception {
        byte[] ods;
        try (var in = getClass().getResourceAsStream("/transfer/soci-libreoffice.ods")) {
            ods = in.readAllBytes();
        }
        List<Map<String, String>> rows = service.parse(file("soci.ods", MemberSpreadsheetOds.MIME, ods));
        assertThat(rows).hasSize(2);
        assertThat(rows.get(0)).containsEntry("first_name", "Anna").containsEntry("birth_date", "1985-08-01")
                .containsEntry("join_date", "2025-01-15").containsEntry("membership_card_number", "42")
                .containsEntry("notes", "Prima riga\nSeconda riga");
        assertThat(rows.get(1)).containsEntry("last_name", "Blu").containsEntry("join_date", "2024-02-03");
        rows.forEach(service::validate);
    }

    @Test
    void odsWithoutContentIsRefused() {
        MockMultipartFile broken = file("rotto.ods", MemberSpreadsheetOds.MIME, "not a zip".getBytes());
        assertThatThrownBy(() -> service.parse(broken)).isInstanceOf(IllegalArgumentException.class);
    }

    private static String odsContent(byte[] ods) throws Exception {
        try (var zip = new java.util.zip.ZipInputStream(new ByteArrayInputStream(ods))) {
            java.util.zip.ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if ("content.xml".equals(entry.getName())) {
                    return new String(zip.readAllBytes(), StandardCharsets.UTF_8);
                }
            }
        }
        throw new AssertionError("content.xml missing");
    }

    @Test
    void sameEmailWithoutTaxCodeCreatesANewPersonAndAsksTheUser() {
        Association association = new Association();
        association.setId(1L);
        User existing = new User();
        existing.setId(5L);
        existing.setEmail("giulia.bianchi@example.invalid");
        when(users.findAll()).thenReturn(List.of(existing));
        when(users.saveAndFlush(any())).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(9L);
            return saved;
        });
        when(memberships.saveAndFlush(any())).thenAnswer(invocation -> invocation.getArgument(0));

        assertThat(service.enrol(association, service.examples().get(1))).isTrue();
        ArgumentCaptor<DataReviewItem> item = ArgumentCaptor.forClass(DataReviewItem.class);
        verify(reviews).save(item.capture());
        assertThat(item.getValue().getKind()).isEqualTo("POSSIBLE_DUPLICATE_PERSON");
        assertThat(item.getValue().getEntityId()).isEqualTo(5L);
        assertThat(item.getValue().getRelatedId()).isEqualTo(9L);
    }

    @Test
    void memberWhoLeftNeedsTheExitDate() {
        Map<String, String> row = new LinkedHashMap<>(service.examples().get(2));
        row.put("exit_date", "");
        assertThatThrownBy(() -> service.validate(row)).isInstanceOf(IllegalArgumentException.class);
        service.validate(service.examples().get(2));
    }
}
