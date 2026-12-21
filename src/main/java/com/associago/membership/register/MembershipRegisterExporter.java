package com.associago.membership.register;

import com.associago.association.Association;
import com.associago.report.ReportService;
import com.associago.shared.i18n.Messages;
import com.associago.shared.xlsx.XlsxReport;
import com.opencsv.CSVWriter;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/** CSV, spreadsheet and PDF copies of the members register. */
@Component
public class MembershipRegisterExporter {

    private final ReportService reports;
    private final Messages messages;

    public MembershipRegisterExporter(ReportService reports, Messages messages) {
        this.reports = reports;
        this.messages = messages;
    }

    public byte[] pdf(List<RegisterLine> lines, Association association, Integer year, Locale locale) throws IOException {
        return reports.generateMembersRegister(lines, association, year, locale);
    }

    /** The register as a spreadsheet: dates as date cells, in register order. */
    public byte[] xlsx(List<RegisterLine> lines, Association association, Integer year, Locale locale) throws IOException {
        List<List<Object>> rows = new ArrayList<>();
        for (RegisterLine line : lines) {
            rows.add(Arrays.asList(line.registerNumber(), line.lastName(), line.firstName(), line.taxCode(), line.birthDate(),
                    line.cardNumber(), line.admissionDate(), line.exitDate(),
                    line.status() == null ? null : messages.label(locale, "enum.memberStatus", line.status()), line.exitReason()));
        }
        List<String> headers = Arrays.stream(new String[]{"label.number", "label.lastName", "label.firstName", "label.fiscalCode",
                "register.birthDate", "register.card", "register.admission", "register.exit", "label.status", "register.exitReason"})
                .map(code -> messages.get(locale, code)).toList();
        String title = year == null ? messages.get(locale, "register.title") : messages.get(locale, "register.titleYear", String.valueOf(year));
        return new XlsxReport(messages, locale).sheet(messages.get(locale, "register.title"), headers, rows).finish(title, association);
    }

    public byte[] csv(List<RegisterLine> lines, Locale locale) throws IOException {
        StringWriter out = new StringWriter();
        try (CSVWriter writer = new CSVWriter(out, ';', CSVWriter.DEFAULT_QUOTE_CHARACTER, CSVWriter.DEFAULT_ESCAPE_CHARACTER, "\r\n")) {
            writer.writeNext(new String[]{"register_number", "last_name", "first_name", "tax_code", "birth_date", "card_number",
                    "admission_date", "exit_date", "status", "exit_reason"});
            for (RegisterLine line : lines) {
                writer.writeNext(new String[]{text(line.registerNumber()), safe(line.lastName()), safe(line.firstName()),
                        safe(line.taxCode()), text(line.birthDate()), safe(line.cardNumber()), text(line.admissionDate()),
                        text(line.exitDate()), line.status() == null ? "" : messages.label(locale, "enum.memberStatus", line.status()),
                        safe(line.exitReason())});
            }
        }
        return ("﻿" + out).getBytes(StandardCharsets.UTF_8);
    }

    private static String text(Object value) {
        return Objects.toString(value, "");
    }

    // A cell starting with = + - @ would run as a formula in a spreadsheet.
    private static String safe(String value) {
        String text = Objects.requireNonNullElse(value, "");
        return text.matches("(?s)^\\s*[=+@-].*") ? "'" + text : text;
    }
}
