package com.associago.shared.pdf;

import com.associago.shared.i18n.Messages;
import java.awt.Color;
import java.util.Locale;

/**
 * The footer every PDF shares (TRD-PDF-002/003/004, DESIGN_BRIEF §8.6): a rule, the issuer's details
 * and the page number, the warning to check the document, then its register number and when it was made.
 */
public final class PdfFooter {

    private PdfFooter() {
    }

    /** @param issuer one line about the association (name, address, tax code), or blank */
    public static PdfDocument.FooterPainter standard(Messages messages, Locale locale, String issuer) {
        DocumentStamp stamp = DocumentStamp.current();
        String disclaimer = messages.get(locale, "pdf.disclaimer");
        String made = stampLine(messages, locale, stamp);
        return (pdf, page, count) -> {
            String pageLabel = messages.get(locale, "pdf.page", page, count);
            float pageWidth = pdf.textWidth(pageLabel, pdf.regular, 8);
            pdf.hLine(pdf.left(), pdf.right(), 52, Color.LIGHT_GRAY);
            if (issuer != null && !issuer.isBlank()) {
                pdf.text(pdf.left(), 41, pdf.fit(issuer, pdf.regular, 8, pdf.contentWidth() - pageWidth - 20),
                        pdf.regular, 8, PdfDocument.MUTED);
            }
            pdf.text(pdf.right() - pageWidth, 41, pageLabel, pdf.regular, 8, PdfDocument.MUTED);
            // Each on its own line: the warning is never cut short, whatever the language.
            pdf.text(pdf.left(), 31, pdf.fit(disclaimer, pdf.italic, 7, pdf.contentWidth()), pdf.italic, 7, PdfDocument.MUTED);
            pdf.text(pdf.left(), 21, made, pdf.regular, 7, PdfDocument.MUTED);
        };
    }

    /** "Document no. 2026-000123 · Generated on 12/12/2026 21:30", or only the date when unnumbered. */
    public static String stampLine(Messages messages, Locale locale, DocumentStamp stamp) {
        String made = messages.get(locale, "pdf.generatedOn", PdfText.dateTime(stamp.localTime(), locale));
        return stamp.number() == null ? made : messages.get(locale, "pdf.documentNumber", stamp.number()) + " · " + made;
    }
}
