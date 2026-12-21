package com.associago.shared.xlsx;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** Sheet names and date formats that every spreadsheet program accepts. */
class XlsxReportTests {

    @Test
    void sheetNamesAreShortWithoutForbiddenCharactersAndUnique() {
        List<String> used = new ArrayList<>();
        assertThat(XlsxReport.uniqueName("Entrate/uscite [2026]: dettaglio molto lungo", used))
                .hasSizeLessThanOrEqualTo(XlsxReport.MAX_SHEET_NAME).doesNotContain("/", "[", "]", ":");
        assertThat(XlsxReport.uniqueName("Presenze", used)).isEqualTo("Presenze");
        assertThat(XlsxReport.uniqueName("presenze", used)).isEqualTo("presenze (2)");
        assertThat(XlsxReport.uniqueName(" ", used)).isEqualTo("Sheet");
    }

    @Test
    void datesFollowTheLanguageWithFourDigitYears() {
        assertThat(XlsxReport.dateFormat(Locale.ITALIAN)).isEqualTo("dd/mm/yyyy");
        assertThat(XlsxReport.dateFormat(Locale.GERMAN)).isEqualTo("dd.mm.yyyy");
        assertThat(XlsxReport.dateFormat(Locale.forLanguageTag("nl"))).contains("yyyy").doesNotContain("yyyyy");
    }
}
