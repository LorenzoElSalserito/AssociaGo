package com.associago.report;

import static org.assertj.core.api.Assertions.assertThat;

import com.associago.association.Association;
import com.associago.finance.Transaction;
import com.associago.finance.TransactionType;
import com.associago.shared.i18n.Messages;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Locale;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** The receipt carries the same entry reference the app shows, from the record id only. */
class ReceiptReferenceTests {

    private final Messages messages = Messages.standalone();
    private final ReportService reports = new ReportService(messages);

    @ParameterizedTest
    @ValueSource(strings = {"it", "en", "de", "es", "fr"})
    void receiptShowsTheEntryReference(String language) throws Exception {
        Locale locale = Locale.forLanguageTag(language);
        Transaction transaction = transaction();
        transaction.setId(1234L);

        String text = text(reports.generateTransactionReceipt(transaction, null, association(), locale));

        assertThat(text).contains(messages.get(locale, "label.reference"),
                messages.get(locale, "reference.transaction", "1234"));
        assertThat(messages.get(locale, "reference.transaction", "1234")).contains("1234").doesNotContain("1.234", "1,234");
    }

    @ParameterizedTest
    @ValueSource(strings = {"it", "en"})
    void anUnsavedEntryHasNoInventedReference(String language) throws Exception {
        Locale locale = Locale.forLanguageTag(language);

        String text = text(reports.generateTransactionReceipt(transaction(), null, association(), locale));

        assertThat(text).doesNotContain(messages.get(locale, "label.reference"));
    }

    private static Transaction transaction() {
        Transaction transaction = new Transaction();
        transaction.setAssociationId(1L);
        transaction.setDate(LocalDate.of(2026, 3, 1));
        transaction.setAmount(new BigDecimal("50.00"));
        transaction.setType(TransactionType.INCOME);
        transaction.setCategory("Quote");
        transaction.setDescription("Quota associativa");
        return transaction;
    }

    private static Association association() {
        Association association = new Association();
        association.setId(1L);
        association.setName("Associazione Più Insieme");
        return association;
    }

    private static String text(byte[] pdf) throws Exception {
        try (PDDocument document = Loader.loadPDF(pdf)) {
            return new PDFTextStripper().getText(document).replaceAll("\\s+", " ");
        }
    }
}
