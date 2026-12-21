package com.associago.transfer;

import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;
import org.dhatim.fastexcel.Workbook;
import org.dhatim.fastexcel.Worksheet;
import org.dhatim.fastexcel.reader.Cell;
import org.dhatim.fastexcel.reader.CellType;
import org.dhatim.fastexcel.reader.ReadableWorkbook;
import org.dhatim.fastexcel.reader.Row;
import org.dhatim.fastexcel.reader.Sheet;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/**
 * The members workbook (.xlsx): a sheet to fill in, a sheet of worked examples
 * that is never imported, and a sheet of instructions in the user's language.
 * Only the sheet whose header holds first_name and last_name is read back, so
 * the examples can stay in the file.
 */
final class MemberWorkbook {

    static final String MEMBERS_SHEET = "members";
    static final String EXAMPLES_SHEET = "examples";
    private static final Set<String> DATE_FIELDS = Set.of("birth_date", "join_date", "expiration_date", "exit_date");
    static final int MAX_ROWS = 5000;
    private static final int TEMPLATE_ROWS = 500;

    private MemberWorkbook() {
    }

    /** Writes the workbook: data rows (or an empty sheet for the template), examples, instructions. */
    static byte[] write(List<String> fields, List<Map<String, String>> rows, List<Map<String, String>> examples,
                        Messages messages) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Workbook workbook = new Workbook(out, "AssociaGo", "1.0");
        Worksheet members = workbook.newWorksheet(MEMBERS_SHEET);
        writeSheet(members, fields, rows, messages);
        int lastRow = Math.max(rows.size(), TEMPLATE_ROWS);
        listValidation(members, fields, "status", lastRow, MemberTransferService.STATUSES);
        listValidation(members, fields, "gender", lastRow, List.of("M", "F"));
        Worksheet sample = workbook.newWorksheet(EXAMPLES_SHEET);
        writeSheet(sample, fields, examples, messages);
        Worksheet help = workbook.newWorksheet(messages.get("transfer.xlsx.instructionsSheet"));
        writeInstructions(help, fields, messages);
        workbook.finish();
        return out.toByteArray();
    }

    private static void writeSheet(Worksheet sheet, List<String> fields, List<Map<String, String>> rows, Messages messages) {
        for (int c = 0; c < fields.size(); c++) {
            String field = fields.get(c);
            sheet.value(0, c, field);
            sheet.style(0, c).bold().fillColor("DDEBF7").set();
            sheet.value(1, c, messages.get("transfer.field." + field));
            sheet.style(1, c).italic().fontColor("595959").set();
            sheet.width(c, Math.max(14, field.length() + 4));
        }
        for (int r = 0; r < rows.size(); r++) {
            Map<String, String> row = rows.get(r);
            for (int c = 0; c < fields.size(); c++) {
                String value = row.getOrDefault(fields.get(c), "");
                if (!value.isEmpty()) {
                    sheet.value(r + 2, c, value);
                }
            }
        }
        sheet.freezePane(0, 2);
    }

    private static void listValidation(Worksheet sheet, List<String> fields, String field, int lastRow, List<String> values) {
        int column = fields.indexOf(field);
        if (column < 0) {
            return;
        }
        sheet.range(2, column, lastRow + 1, column).validateWithListByFormula("\"" + String.join(",", values) + "\"");
    }

    private static void writeInstructions(Worksheet sheet, List<String> fields, Messages messages) {
        sheet.width(0, 26);
        sheet.width(1, 90);
        int row = 0;
        sheet.value(row, 0, messages.get("transfer.xlsx.title"));
        sheet.style(row, 0).bold().fontSize(14).set();
        row += 2;
        for (int i = 1; i <= 6; i++) {
            sheet.value(row++, 1, messages.get("transfer.xlsx.step" + i));
        }
        row++;
        sheet.value(row, 0, messages.get("transfer.xlsx.columns"));
        sheet.style(row++, 0).bold().set();
        for (String field : fields) {
            sheet.value(row, 0, field);
            sheet.value(row++, 1, messages.get("transfer.field." + field) + " — " + messages.get("transfer.help." + field));
        }
    }

    /** Reads the sheet to import. Rows 1 and 2 are the field names and their labels. */
    static List<Map<String, String>> read(byte[] bytes, List<String> fields) throws IOException {
        try (ReadableWorkbook workbook = new ReadableWorkbook(new ByteArrayInputStream(bytes))) {
            Sheet sheet = workbook.getSheets()
                    .filter(s -> !EXAMPLES_SHEET.equalsIgnoreCase(s.getName()))
                    .filter(s -> MEMBERS_SHEET.equalsIgnoreCase(s.getName()) || hasHeader(s))
                    .findFirst()
                    .orElseThrow(() -> new LocalizedException("transfer.requiredHeaders"));
            List<Row> rows = sheet.read();
            if (rows.isEmpty()) {
                throw new LocalizedException("transfer.missingHeader");
            }
            List<String> columns = new ArrayList<>();
            Row header = rows.get(0);
            for (int c = 0; c < header.getCellCount(); c++) {
                columns.add(MemberTransferService.alias(text(header.getOptionalCell(c), false).trim().toLowerCase()));
            }
            if (!columns.containsAll(List.of("first_name", "last_name"))) {
                throw new LocalizedException("transfer.requiredHeaders");
            }
            List<Map<String, String>> result = new ArrayList<>();
            for (int r = 1; r < rows.size(); r++) {
                Row row = rows.get(r);
                if (r == 1 && isLabelRow(row, columns)) {
                    continue;
                }
                Map<String, String> values = new LinkedHashMap<>();
                boolean empty = true;
                for (int c = 0; c < columns.size(); c++) {
                    String column = columns.get(c);
                    String value = text(row.getOptionalCell(c), DATE_FIELDS.contains(column)).trim();
                    empty &= value.isEmpty();
                    if (fields.contains(column)) {
                        values.put(column, value);
                    }
                }
                if (!empty) {
                    result.add(values);
                }
                if (result.size() > MAX_ROWS) {
                    throw new LocalizedException("transfer.rowLimit");
                }
            }
            return result;
        }
    }

    /**
     * Turns the rows of a sheet (already read as text) into records, with the
     * same rules as the .xlsx: row 1 holds the field names, row 2 may repeat
     * them as labels, empty rows are skipped, dates may be dd/mm/yyyy.
     */
    static List<Map<String, String>> records(List<List<String>> rows, List<String> fields) {
        if (rows.isEmpty()) {
            throw new LocalizedException("transfer.missingHeader");
        }
        List<String> columns = rows.get(0).stream()
                .map(name -> MemberTransferService.alias(name.trim().toLowerCase(Locale.ROOT)))
                .toList();
        if (!columns.containsAll(List.of("first_name", "last_name"))) {
            throw new LocalizedException("transfer.requiredHeaders");
        }
        int firstName = columns.indexOf("first_name");
        List<Map<String, String>> result = new ArrayList<>();
        for (int r = 1; r < rows.size(); r++) {
            List<String> row = rows.get(r);
            if (r == 1 && firstName < row.size() && LABELS.contains(row.get(firstName).trim().toLowerCase(Locale.ROOT))) {
                continue;
            }
            Map<String, String> values = new LinkedHashMap<>();
            boolean empty = true;
            for (int c = 0; c < columns.size(); c++) {
                String column = columns.get(c);
                String value = c < row.size() ? row.get(c).trim() : "";
                if (DATE_FIELDS.contains(column)) {
                    value = MemberSpreadsheetOds.isoDate(value);
                }
                empty &= value.isEmpty();
                if (fields.contains(column)) {
                    values.put(column, value);
                }
            }
            if (!empty) {
                result.add(values);
            }
            if (result.size() > MAX_ROWS) {
                throw new LocalizedException("transfer.rowLimit");
            }
        }
        return result;
    }

    private static boolean hasHeader(Sheet sheet) {
        try {
            return sheet.openStream().findFirst().map(row -> {
                List<String> names = new ArrayList<>();
                for (int c = 0; c < row.getCellCount(); c++) {
                    names.add(text(row.getOptionalCell(c), false).trim().toLowerCase());
                }
                return names.contains("first_name") && names.contains("last_name");
            }).orElse(false);
        } catch (IOException e) {
            return false;
        }
    }

    // The second row of our own files repeats the columns as readable labels.
    private static boolean isLabelRow(Row row, List<String> columns) {
        String value = text(row.getOptionalCell(columns.indexOf("first_name")), false).trim().toLowerCase();
        return LABELS.contains(value);
    }

    // Labels of first_name in the five languages (transfer.field.first_name).
    private static final Set<String> LABELS = Set.of("nome", "first name", "vorname", "nombre", "prénom", "prenom");

    private static String text(Optional<Cell> optional, boolean date) {
        if (optional.isEmpty()) {
            return "";
        }
        Cell cell = optional.get();
        if (cell.getType() == CellType.EMPTY || cell.getType() == CellType.ERROR) {
            return "";
        }
        if (cell.getType() == CellType.NUMBER) {
            if (date) {
                LocalDateTime value = cell.asDate();
                return value == null ? "" : value.toLocalDate().toString();
            }
            BigDecimal number = cell.asNumber();
            return number == null ? "" : number.stripTrailingZeros().toPlainString();
        }
        if (cell.getType() == CellType.BOOLEAN) {
            return String.valueOf(cell.asBoolean());
        }
        String text = cell.getText();
        if (date && text != null && text.matches("\\d{1,2}/\\d{1,2}/\\d{4}")) {
            String[] parts = text.split("/");
            return LocalDate.of(Integer.parseInt(parts[2]), Integer.parseInt(parts[1]), Integer.parseInt(parts[0])).toString();
        }
        return text == null ? "" : text;
    }
}
