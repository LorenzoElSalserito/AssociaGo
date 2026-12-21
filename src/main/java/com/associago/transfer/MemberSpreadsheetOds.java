package com.associago.transfer;

import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;

import javax.xml.stream.XMLInputFactory;
import javax.xml.stream.XMLStreamConstants;
import javax.xml.stream.XMLStreamException;
import javax.xml.stream.XMLStreamReader;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.zip.CRC32;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import java.util.zip.ZipOutputStream;

/**
 * The members spreadsheet in OpenDocument format (.ods), the first format we
 * offer: the same three sheets as the .xlsx (members to fill in, examples that
 * are never imported, instructions), written and read with the JDK only.
 */
final class MemberSpreadsheetOds {

    static final String MIME = "application/vnd.oasis.opendocument.spreadsheet";
    private static final String NS_TABLE = "urn:oasis:names:tc:opendocument:xmlns:table:1.0";
    private static final String NS_OFFICE = "urn:oasis:names:tc:opendocument:xmlns:office:1.0";
    private static final String NS_TEXT = "urn:oasis:names:tc:opendocument:xmlns:text:1.0";
    // A 5 MB file must not unpack into an unbounded document.
    private static final long MAX_CONTENT_BYTES = 64L * 1024 * 1024;
    private static final int MAX_COLUMNS = 256;
    private static final int TEMPLATE_ROWS = 500;

    private MemberSpreadsheetOds() {
    }

    // ---------------------------------------------------------------- writing

    static byte[] write(List<String> fields, List<Map<String, String>> rows, List<Map<String, String>> examples,
                        Messages messages) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        try (ZipOutputStream zip = new ZipOutputStream(bytes)) {
            byte[] mimetype = MIME.getBytes(StandardCharsets.US_ASCII);
            ZipEntry first = new ZipEntry("mimetype");
            first.setMethod(ZipEntry.STORED);
            first.setSize(mimetype.length);
            CRC32 crc = new CRC32();
            crc.update(mimetype);
            first.setCrc(crc.getValue());
            zip.putNextEntry(first);
            zip.write(mimetype);
            zip.closeEntry();
            entry(zip, "META-INF/manifest.xml", manifest());
            entry(zip, "styles.xml", STYLES);
            entry(zip, "settings.xml", settings());
            entry(zip, "content.xml", content(fields, rows, examples, messages));
        }
        return bytes.toByteArray();
    }

    private static void entry(ZipOutputStream zip, String name, String xml) throws IOException {
        zip.putNextEntry(new ZipEntry(name));
        zip.write(xml.getBytes(StandardCharsets.UTF_8));
        zip.closeEntry();
    }

    private static String content(List<String> fields, List<Map<String, String>> rows,
                                  List<Map<String, String>> examples, Messages messages) {
        StringBuilder xml = new StringBuilder(64 * 1024);
        xml.append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<office:document-content")
                .append(" xmlns:office=\"").append(NS_OFFICE).append('"')
                .append(" xmlns:style=\"urn:oasis:names:tc:opendocument:xmlns:style:1.0\"")
                .append(" xmlns:text=\"").append(NS_TEXT).append('"')
                .append(" xmlns:table=\"").append(NS_TABLE).append('"')
                .append(" xmlns:fo=\"urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0\"")
                .append(" office:version=\"1.3\">")
                .append("<office:automatic-styles>")
                .append(columnStyles())
                .append(columnStyle("co-key", "5cm")).append(columnStyle("co-text", "18cm"))
                .append("<style:style style:name=\"ce-head\" style:family=\"table-cell\">")
                .append("<style:table-cell-properties fo:background-color=\"#ddebf7\"/>")
                .append("<style:text-properties fo:font-weight=\"bold\"/></style:style>")
                .append("<style:style style:name=\"ce-label\" style:family=\"table-cell\">")
                .append("<style:text-properties fo:font-style=\"italic\" fo:color=\"#595959\"/></style:style>")
                .append("<style:style style:name=\"ce-title\" style:family=\"table-cell\">")
                .append("<style:text-properties fo:font-weight=\"bold\" fo:font-size=\"14pt\"/></style:style>")
                .append("</office:automatic-styles><office:body><office:spreadsheet>")
                .append("<table:content-validations>")
                .append(listValidation("val-status", MemberTransferService.STATUSES))
                .append(listValidation("val-gender", List.of("M", "F")))
                .append("</table:content-validations>");
        sheet(xml, MemberWorkbook.MEMBERS_SHEET, fields, rows, messages, true, examples);
        sheet(xml, MemberWorkbook.EXAMPLES_SHEET, fields, examples, messages, false, examples);
        instructions(xml, fields, messages);
        xml.append("</office:spreadsheet></office:body></office:document-content>");
        return xml.toString();
    }

    // Column widths in characters; each column takes the smallest one that fits its content.
    private static final int[] WIDTHS = {12, 16, 20, 26, 32, 40};

    private static String columnStyles() {
        StringBuilder styles = new StringBuilder();
        for (int chars : WIDTHS) {
            styles.append(columnStyle("co-" + chars, String.format(Locale.ROOT, "%.2fcm", chars * 0.21)));
        }
        return styles.toString();
    }

    private static String widthStyle(String field, String label, List<Map<String, String>> rows,
                                     List<Map<String, String>> examples) {
        int longest = Math.max(field.length(), label.length()) + 2;
        for (List<Map<String, String>> list : List.of(rows, examples)) {
            for (int i = 0; i < Math.min(list.size(), 200); i++) {
                longest = Math.max(longest, list.get(i).getOrDefault(field, "").length() + 2);
            }
        }
        for (int chars : WIDTHS) {
            if (longest <= chars) {
                return "co-" + chars;
            }
        }
        return "co-" + WIDTHS[WIDTHS.length - 1];
    }

    private static String columnStyle(String name, String width) {
        return "<style:style style:name=\"" + name + "\" style:family=\"table-column\">"
                + "<style:table-column-properties style:column-width=\"" + width + "\"/></style:style>";
    }

    private static String listValidation(String name, List<String> values) {
        StringBuilder list = new StringBuilder();
        for (String value : values) {
            list.append(list.isEmpty() ? "" : ";").append("&quot;").append(escape(value)).append("&quot;");
        }
        return "<table:content-validation table:name=\"" + name + "\" table:allow-empty-cell=\"true\""
                + " table:display-list=\"unsorted\" table:condition=\"of:cell-content-is-in-list(" + list + ")\"/>";
    }

    private static void sheet(StringBuilder xml, String name, List<String> fields, List<Map<String, String>> rows,
                              Messages messages, boolean validated, List<Map<String, String>> examples) {
        xml.append("<table:table table:name=\"").append(escape(name)).append("\">");
        for (String field : fields) {
            xml.append("<table:table-column table:style-name=\"")
                    .append(widthStyle(field, messages.get("transfer.field." + field), rows, examples)).append("\"/>");
        }
        xml.append("<table:table-row>");
        fields.forEach(field -> cell(xml, field, "ce-head", null));
        xml.append("</table:table-row><table:table-row>");
        fields.forEach(field -> cell(xml, messages.get("transfer.field." + field), "ce-label", null));
        xml.append("</table:table-row>");
        for (Map<String, String> row : rows) {
            xml.append("<table:table-row>");
            for (String field : fields) {
                cell(xml, row.getOrDefault(field, ""), null, validated ? validation(field) : null);
            }
            xml.append("</table:table-row>");
        }
        if (validated) {
            // Empty rows ready to fill in, with the drop-down lists on status and gender.
            int empty = Math.max(0, TEMPLATE_ROWS - rows.size());
            if (empty > 0) {
                xml.append("<table:table-row table:number-rows-repeated=\"").append(empty).append("\">");
                for (String field : fields) {
                    String rule = validation(field);
                    xml.append("<table:table-cell")
                            .append(rule == null ? "" : " table:content-validation-name=\"" + rule + "\"").append("/>");
                }
                xml.append("</table:table-row>");
            }
        }
        xml.append("</table:table>");
    }

    private static String validation(String field) {
        return switch (field) {
            case "status" -> "val-status";
            case "gender" -> "val-gender";
            default -> null;
        };
    }

    private static void cell(StringBuilder xml, String value, String style, String rule) {
        xml.append("<table:table-cell");
        if (style != null) {
            xml.append(" table:style-name=\"").append(style).append('"');
        }
        if (rule != null) {
            xml.append(" table:content-validation-name=\"").append(rule).append('"');
        }
        if (value == null || value.isEmpty()) {
            xml.append("/>");
            return;
        }
        xml.append(" office:value-type=\"string\">");
        for (String line : value.split("\n", -1)) {
            xml.append("<text:p>").append(escape(line)).append("</text:p>");
        }
        xml.append("</table:table-cell>");
    }

    private static void instructions(StringBuilder xml, List<String> fields, Messages messages) {
        xml.append("<table:table table:name=\"").append(escape(messages.get("transfer.xlsx.instructionsSheet")))
                .append("\"><table:table-column table:style-name=\"co-key\"/>")
                .append("<table:table-column table:style-name=\"co-text\"/>");
        row(xml, messages.get("transfer.xlsx.title"), "ce-title", "");
        row(xml, "", null, "");
        for (int i = 1; i <= 6; i++) {
            row(xml, "", null, messages.get("transfer.xlsx.step" + i));
        }
        row(xml, "", null, "");
        row(xml, messages.get("transfer.xlsx.columns"), "ce-head", "");
        for (String field : fields) {
            row(xml, field, null, messages.get("transfer.field." + field) + " — " + messages.get("transfer.help." + field));
        }
        xml.append("</table:table>");
    }

    private static void row(StringBuilder xml, String key, String style, String text) {
        xml.append("<table:table-row>");
        cell(xml, key, style, null);
        cell(xml, text, null, null);
        xml.append("</table:table-row>");
    }

    private static String manifest() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
                + "<manifest:manifest xmlns:manifest=\"urn:oasis:names:tc:opendocument:xmlns:manifest:1.0\""
                + " manifest:version=\"1.3\">"
                + "<manifest:file-entry manifest:full-path=\"/\" manifest:version=\"1.3\" manifest:media-type=\"" + MIME + "\"/>"
                + "<manifest:file-entry manifest:full-path=\"content.xml\" manifest:media-type=\"text/xml\"/>"
                + "<manifest:file-entry manifest:full-path=\"styles.xml\" manifest:media-type=\"text/xml\"/>"
                + "<manifest:file-entry manifest:full-path=\"settings.xml\" manifest:media-type=\"text/xml\"/>"
                + "</manifest:manifest>";
    }

    private static final String STYLES = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
            + "<office:document-styles xmlns:office=\"" + NS_OFFICE + "\" office:version=\"1.3\"/>";

    // Rows 1 and 2 (field names and labels) stay visible while scrolling the members sheet.
    private static String settings() {
        String item = "<config:config-item config:name=\"%s\" config:type=\"%s\">%s</config:config-item>";
        return "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"
                + "<office:document-settings xmlns:office=\"" + NS_OFFICE + "\""
                + " xmlns:config=\"urn:oasis:names:tc:opendocument:xmlns:config:1.0\" office:version=\"1.3\">"
                + "<office:settings><config:config-item-set config:name=\"ooo:view-settings\">"
                + "<config:config-item-map-indexed config:name=\"Views\"><config:config-item-map-entry>"
                + String.format(item, "ViewId", "string", "view1")
                + "<config:config-item-map-named config:name=\"Tables\">"
                + "<config:config-item-map-entry config:name=\"" + MemberWorkbook.MEMBERS_SHEET + "\">"
                + String.format(item, "VerticalSplitMode", "short", "2")
                + String.format(item, "VerticalSplitPosition", "int", "2")
                + String.format(item, "ActiveSplitRange", "short", "2")
                + String.format(item, "PositionTop", "int", "0")
                + String.format(item, "PositionBottom", "int", "2")
                + "</config:config-item-map-entry></config:config-item-map-named>"
                + "</config:config-item-map-entry></config:config-item-map-indexed>"
                + "</config:config-item-set></office:settings></office:document-settings>";
    }

    private static String escape(String value) {
        StringBuilder out = new StringBuilder(value.length());
        for (char c : value.toCharArray()) {
            switch (c) {
                case '&' -> out.append("&amp;");
                case '<' -> out.append("&lt;");
                case '>' -> out.append("&gt;");
                case '"' -> out.append("&quot;");
                default -> {
                    // XML 1.0 has no place for other control characters.
                    if (c >= 0x20 || c == '\t' || c == '\n' || c == '\r') {
                        out.append(c);
                    }
                }
            }
        }
        return out.toString();
    }

    // ---------------------------------------------------------------- reading

    /** Reads the sheet to import, with the same rules as the .xlsx. */
    static List<Map<String, String>> read(byte[] bytes, List<String> fields) throws IOException {
        Map<String, List<List<String>>> sheets = sheets(content(bytes));
        List<List<String>> table = null;
        for (Map.Entry<String, List<List<String>>> sheet : sheets.entrySet()) {
            if (MemberWorkbook.EXAMPLES_SHEET.equalsIgnoreCase(sheet.getKey())) {
                continue;
            }
            if (MemberWorkbook.MEMBERS_SHEET.equalsIgnoreCase(sheet.getKey()) || hasHeader(sheet.getValue())) {
                table = sheet.getValue();
                break;
            }
        }
        if (table == null) {
            throw new LocalizedException("transfer.requiredHeaders");
        }
        return MemberWorkbook.records(table, fields);
    }

    private static boolean hasHeader(List<List<String>> rows) {
        if (rows.isEmpty()) {
            return false;
        }
        List<String> names = rows.get(0).stream().map(s -> s.trim().toLowerCase(Locale.ROOT)).toList();
        return names.contains("first_name") && names.contains("last_name");
    }

    private static byte[] content(byte[] bytes) throws IOException {
        try (ZipInputStream zip = new ZipInputStream(new ByteArrayInputStream(bytes))) {
            ZipEntry entry;
            while ((entry = zip.getNextEntry()) != null) {
                if ("content.xml".equals(entry.getName())) {
                    return bounded(zip);
                }
            }
        }
        throw new LocalizedException("transfer.invalidFile");
    }

    private static byte[] bounded(InputStream in) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        byte[] buffer = new byte[64 * 1024];
        long total = 0;
        int read;
        while ((read = in.read(buffer)) > 0) {
            total += read;
            if (total > MAX_CONTENT_BYTES) {
                throw new LocalizedException("transfer.fileSize");
            }
            out.write(buffer, 0, read);
        }
        return out.toByteArray();
    }

    private static Map<String, List<List<String>>> sheets(byte[] content) {
        XMLInputFactory factory = XMLInputFactory.newFactory();
        factory.setProperty(XMLInputFactory.SUPPORT_DTD, false);
        factory.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
        Map<String, List<List<String>>> sheets = new LinkedHashMap<>();
        try {
            XMLStreamReader xml = factory.createXMLStreamReader(new ByteArrayInputStream(content));
            List<List<String>> rows = null;
            TreeMap<Integer, String> row = null;
            int rowRepeat = 1;
            int column = 0;
            while (xml.hasNext()) {
                int event = xml.next();
                if (event == XMLStreamConstants.START_ELEMENT && NS_TABLE.equals(xml.getNamespaceURI())) {
                    switch (xml.getLocalName()) {
                        case "table" -> {
                            rows = new ArrayList<>();
                            sheets.put(xml.getAttributeValue(NS_TABLE, "name"), rows);
                        }
                        case "table-row" -> {
                            row = new TreeMap<>();
                            column = 0;
                            rowRepeat = repeat(xml.getAttributeValue(NS_TABLE, "number-rows-repeated"));
                        }
                        case "table-cell", "covered-table-cell" -> {
                            int repeat = repeat(xml.getAttributeValue(NS_TABLE, "number-columns-repeated"));
                            String value = cellValue(xml);
                            if (row != null && !value.isEmpty()) {
                                for (int i = 0; i < repeat && column + i < MAX_COLUMNS; i++) {
                                    row.put(column + i, value);
                                }
                            }
                            column += repeat;
                        }
                        default -> {
                            // Columns, styles and the rest of the sheet carry no data.
                        }
                    }
                } else if (event == XMLStreamConstants.END_ELEMENT && NS_TABLE.equals(xml.getNamespaceURI())
                        && "table-row".equals(xml.getLocalName()) && rows != null && row != null) {
                    List<String> values = dense(row);
                    // Repeated empty rows are padding: only filled rows are repeated for real.
                    int copies = values.isEmpty() ? 1 : Math.min(rowRepeat, MemberWorkbook.MAX_ROWS + 2);
                    for (int i = 0; i < copies; i++) {
                        rows.add(values);
                    }
                    if (rows.size() > MemberWorkbook.MAX_ROWS + 2) {
                        throw new LocalizedException("transfer.rowLimit");
                    }
                    row = null;
                }
            }
        } catch (XMLStreamException e) {
            throw new LocalizedException("transfer.invalidFile");
        }
        return sheets;
    }

    private static int repeat(String attribute) {
        if (attribute == null) {
            return 1;
        }
        try {
            return Math.max(1, Integer.parseInt(attribute));
        } catch (NumberFormatException e) {
            return 1;
        }
    }

    private static List<String> dense(TreeMap<Integer, String> row) {
        if (row.isEmpty()) {
            return List.of();
        }
        List<String> values = new ArrayList<>();
        for (int c = 0; c <= row.lastKey(); c++) {
            values.add(row.getOrDefault(c, ""));
        }
        return values;
    }

    // Typed cells keep their value attribute; text cells are read from their paragraphs.
    private static String cellValue(XMLStreamReader xml) throws XMLStreamException {
        String type = xml.getAttributeValue(NS_OFFICE, "value-type");
        String typed = switch (type == null ? "" : type) {
            case "date" -> {
                String date = xml.getAttributeValue(NS_OFFICE, "date-value");
                yield date == null ? null : date.substring(0, Math.min(10, date.length()));
            }
            case "float", "percentage", "currency" -> {
                String number = xml.getAttributeValue(NS_OFFICE, "value");
                yield number == null ? null : new BigDecimal(number).stripTrailingZeros().toPlainString();
            }
            case "boolean" -> xml.getAttributeValue(NS_OFFICE, "boolean-value");
            default -> null;
        };
        String text = paragraphs(xml);
        return typed != null ? typed : text;
    }

    // Consumes the cell up to its end tag and returns its text, one line per paragraph.
    private static String paragraphs(XMLStreamReader xml) throws XMLStreamException {
        StringBuilder text = new StringBuilder();
        int depth = 1;
        int paragraphs = 0;
        while (depth > 0 && xml.hasNext()) {
            int event = xml.next();
            if (event == XMLStreamConstants.START_ELEMENT) {
                depth++;
                if (NS_TEXT.equals(xml.getNamespaceURI())) {
                    switch (xml.getLocalName()) {
                        case "p" -> {
                            if (paragraphs++ > 0) {
                                text.append('\n');
                            }
                        }
                        case "s" -> text.append(" ".repeat(Math.min(repeat(xml.getAttributeValue(NS_TEXT, "c")), 1000)));
                        case "tab" -> text.append('\t');
                        case "line-break" -> text.append('\n');
                        default -> {
                            // Spans and links only carry formatting around the text.
                        }
                    }
                }
            } else if (event == XMLStreamConstants.END_ELEMENT) {
                depth--;
            } else if (event == XMLStreamConstants.CHARACTERS || event == XMLStreamConstants.CDATA) {
                if (paragraphs > 0) {
                    text.append(xml.getText());
                }
            }
        }
        return text.toString();
    }

    /** Converts a dd/mm/yyyy date typed as text, like the .xlsx reader. */
    static String isoDate(String value) {
        if (value.matches("\\d{1,2}/\\d{1,2}/\\d{4}")) {
            String[] parts = value.split("/");
            return LocalDate.of(Integer.parseInt(parts[2]), Integer.parseInt(parts[1]), Integer.parseInt(parts[0])).toString();
        }
        return value;
    }
}
