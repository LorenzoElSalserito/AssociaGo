package com.associago.shared.xlsx;

import com.associago.association.Association;
import com.associago.shared.i18n.Messages;
import com.associago.shared.pdf.DocumentStamp;
import org.dhatim.fastexcel.Workbook;
import org.dhatim.fastexcel.Worksheet;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.chrono.IsoChronology;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.FormatStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Spreadsheet copy of a report (ADR-010, TRD-PDF-011). Dates are date cells and amounts number cells, so
 * the file sorts and sums as it is; each data sheet keeps its header in view with filters on it; the last
 * sheet names the document, the association and when it was made, with the disclaimer of every export.
 */
public final class XlsxReport {

    static final int MAX_SHEET_NAME = 31;
    private static final String HEADER_FILL = "DDEBF7";
    private static final String MONEY_FORMAT = "#,##0.00";
    private static final int MIN_WIDTH = 10;
    private static final int MAX_WIDTH = 60;

    private final Messages messages;
    private final Locale locale;
    private final List<SheetData> sheets = new ArrayList<>();

    private record SheetData(String name, List<String> headers, List<List<Object>> rows) {
    }

    public XlsxReport(Messages messages, Locale locale) {
        this.messages = messages;
        this.locale = locale;
    }

    /** Adds a data sheet; a row value may be text, a number, a date, a date-time, a time or null. */
    public XlsxReport sheet(String name, List<String> headers, List<List<Object>> rows) {
        sheets.add(new SheetData(name, List.copyOf(headers), rows));
        return this;
    }

    /** Writes the data sheets and the notice sheet. */
    public byte[] finish(String title, Association association) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Workbook workbook = new Workbook(out, "AssociaGo", "1.0");
        String dateFormat = dateFormat(locale);
        List<String> used = new ArrayList<>();
        for (SheetData data : sheets) {
            write(workbook.newWorksheet(uniqueName(data.name(), used)), data, dateFormat);
        }
        notice(workbook.newWorksheet(uniqueName(messages.get(locale, "xlsx.noticeSheet"), used)), title, association, dateFormat);
        workbook.finish();
        return out.toByteArray();
    }

    private void write(Worksheet sheet, SheetData data, String dateFormat) {
        int columns = data.headers().size();
        int[] widths = new int[columns];
        for (int c = 0; c < columns; c++) {
            String header = data.headers().get(c);
            sheet.value(0, c, header);
            sheet.style(0, c).bold().fillColor(HEADER_FILL).set();
            widths[c] = header.length();
        }
        for (int r = 0; r < data.rows().size(); r++) {
            List<Object> row = data.rows().get(r);
            for (int c = 0; c < Math.min(columns, row.size()); c++) {
                widths[c] = Math.max(widths[c], cell(sheet, r + 1, c, row.get(c), dateFormat));
            }
        }
        for (int c = 0; c < columns; c++) {
            sheet.width(c, Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, widths[c] + 2)));
        }
        sheet.freezePane(0, 1);
        if (columns > 0) {
            sheet.setAutoFilter(0, 0, columns - 1);
        }
    }

    /** Writes one typed cell and returns how wide it reads, in characters. */
    private static int cell(Worksheet sheet, int row, int column, Object value, String dateFormat) {
        if (value == null) {
            return 0;
        }
        if (value instanceof BigDecimal amount) {
            sheet.value(row, column, amount);
            sheet.style(row, column).format(MONEY_FORMAT).set();
            return amount.toPlainString().length() + 3;
        }
        if (value instanceof Number number) {
            sheet.value(row, column, number);
            return number.toString().length();
        }
        if (value instanceof LocalDateTime dateTime) {
            sheet.value(row, column, dateTime);
            sheet.style(row, column).format(dateFormat + " hh:mm").set();
            return dateFormat.length() + 6;
        }
        if (value instanceof LocalDate date) {
            sheet.value(row, column, date);
            sheet.style(row, column).format(dateFormat).set();
            return dateFormat.length();
        }
        String text = value instanceof LocalTime time ? time.format(DateTimeFormatter.ofPattern("HH:mm")) : value.toString();
        sheet.value(row, column, text);
        return text.length();
    }

    private void notice(Worksheet sheet, String title, Association association, String dateFormat) {
        sheet.width(0, 24);
        sheet.width(1, 90);
        sheet.value(0, 0, title);
        sheet.style(0, 0).bold().fontSize(14).set();
        sheet.value(2, 0, messages.get(locale, "xlsx.association"));
        sheet.value(2, 1, association == null || association.getName() == null ? "" : association.getName());
        sheet.value(3, 0, messages.get(locale, "xlsx.document"));
        sheet.value(3, 1, title);
        DocumentStamp stamp = DocumentStamp.current();
        sheet.value(4, 0, messages.get(locale, "xlsx.generatedAt"));
        sheet.value(4, 1, stamp.localTime());
        sheet.style(4, 1).format(dateFormat + " hh:mm").horizontalAlignment("left").set();
        int last = 4;
        if (stamp.number() != null) {
            last = 5;
            sheet.value(5, 0, messages.get(locale, "xlsx.documentNumber"));
            sheet.value(5, 1, stamp.number());
        }
        for (int r = 2; r <= last; r++) {
            sheet.style(r, 0).bold().set();
        }
        sheet.value(last + 2, 0, messages.get(locale, "pdf.disclaimer"));
        sheet.style(last + 2, 0).italic().set();
    }

    /** The date pattern of the language, with four-digit years, in spreadsheet notation. */
    static String dateFormat(Locale locale) {
        String pattern = DateTimeFormatterBuilder.getLocalizedDateTimePattern(FormatStyle.SHORT, null,
                IsoChronology.INSTANCE, locale);
        return pattern.replaceAll("y+", "yyyy").replaceAll("M+", "mm").replaceAll("d+", "dd").replace("'", "");
    }

    /** Spreadsheet sheet names: at most 31 characters, none of : \ / ? * [ ], and unique in the file. */
    static String uniqueName(String name, List<String> used) {
        String base = name == null || name.isBlank() ? "Sheet" : name.replaceAll("[:\\\\/?*\\[\\]]", " ").trim();
        base = base.length() > MAX_SHEET_NAME ? base.substring(0, MAX_SHEET_NAME).trim() : base;
        String candidate = base;
        for (int n = 2; used.stream().anyMatch(candidate::equalsIgnoreCase); n++) {
            String suffix = " (" + n + ")";
            candidate = base.substring(0, Math.min(base.length(), MAX_SHEET_NAME - suffix.length())) + suffix;
        }
        used.add(candidate);
        return candidate;
    }
}
