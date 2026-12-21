package com.associago.shared.pdf;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.cos.COSName;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDResources;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** PDFs embed Outfit, fall back to Noto Sans only where needed and keep the letters of every alphabet. */
class PdfFontsTests {

    private static final String POLISH = "Zażółć gęślą jaźń ŁŚŻ";
    private static final String OTHERS = "Dvořák Ærø Ğüneş Ελένη Ольга Ñandú Ça œuvre";
    /** Pairs that ligatures would merge into one glyph, losing the text when it is copied or read aloud. */
    private static final String LIGATURES = "commettere ottobre affitto fiffle 1/2";

    @Test
    void lettersOfEveryAlphabetSurviveInTheText() throws Exception {
        byte[] pdf = sample();
        try (PDDocument document = Loader.loadPDF(pdf)) {
            String text = new PDFTextStripper().getText(document);
            assertThat(text).contains(POLISH, OTHERS, LIGATURES, "Grassetto ąę", "Corsivo šž");
        }
    }

    @Test
    void suiteFontFirstAndFallbackOnlyForMissingLetters() throws Exception {
        assertThat(fontNames(sample())).hasSize(4)
                .allMatch(name -> name.matches("[A-Z]{6}\\+(Outfit-(Regular|Bold)|NotoSans-Regular)"))
                .anyMatch(name -> name.endsWith("+NotoSans-Regular"));
        byte[] latinOnly;
        try (PdfDocument pdf = new PdfDocument(PDRectangle.A4, null)) {
            pdf.line(POLISH, pdf.regular, 12);
            latinOnly = pdf.finish(null);
        }
        assertThat(fontNames(latinOnly)).singleElement().asString().endsWith("+Outfit-Regular");
    }

    private static List<String> fontNames(byte[] pdf) throws Exception {
        List<PDFont> fonts = new ArrayList<>();
        try (PDDocument document = Loader.loadPDF(pdf)) {
            PDResources resources = document.getPage(0).getResources();
            for (COSName name : resources.getFontNames()) {
                fonts.add(resources.getFont(name));
            }
        }
        assertThat(fonts).allMatch(PDFont::isEmbedded);
        return fonts.stream().map(PDFont::getName).toList();
    }

    @Test
    void coverageMatchesTheFonts() {
        assertThat(POLISH.codePoints().filter(cp -> cp != ' ').allMatch(PdfFonts::covers)).isTrue();
        assertThat(PdfFonts.has(PdfFonts.Face.OUTFIT_REGULAR, 'Ł')).isTrue();
        assertThat(PdfFonts.has(PdfFonts.Face.OUTFIT_REGULAR, 'Ω')).isFalse();
        assertThat(PdfFonts.covers('Ω')).isTrue();
        assertThat(PdfFonts.covers("日".codePointAt(0))).isFalse();
        assertThat(PdfText.sanitize("Łódź 日")).isEqualTo("Łódź ?");
    }

    private static byte[] sample() throws Exception {
        try (PdfDocument pdf = new PdfDocument(PDRectangle.A4, null)) {
            pdf.line(POLISH, pdf.regular, 12);
            pdf.line(OTHERS, pdf.regular, 12);
            pdf.line(LIGATURES, pdf.regular, 12);
            pdf.line("Grassetto ąę " + LIGATURES, pdf.bold, 12);
            pdf.line("Corsivo šž", pdf.italic, 12);
            return pdf.finish(null);
        }
    }
}
