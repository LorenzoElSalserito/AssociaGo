package com.associago.transfer;

import com.associago.association.Association;
import com.associago.association.repository.AssociationRepository;
import com.associago.membership.UserAssociation;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.review.DataReviewItem;
import com.associago.review.DataReviewRepository;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.opencsv.CSVParserBuilder;
import com.opencsv.CSVReader;
import com.opencsv.CSVReaderBuilder;
import com.opencsv.CSVWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.StringReader;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
public class MemberTransferService {
    static final List<String> FIELDS = List.of("first_name", "last_name", "email", "phone", "tax_code", "birth_date",
            "birth_place", "gender", "address", "city", "zip_code", "membership_card_number", "role", "status",
            "join_date", "expiration_date", "notes", "exit_date", "exit_reason");
    static final List<String> STATUSES = List.of("ACTIVE", "EXPIRED", "SUSPENDED", "RESIGNED", "EXCLUDED", "DECEASED");
    // Leaving the association (ADR-015): the members register records the exit with its date.
    static final Set<String> EXIT_STATUSES = Set.of("RESIGNED", "EXCLUDED", "DECEASED");
    static final Set<String> ROLES = Set.of("MEMBER", "FOUNDER", "HONORARY", "PRESIDENT", "VICE_PRESIDENT",
            "SECRETARY", "TREASURER", "COUNCILLOR", "ADMIN");
    private static final int MAX_ROWS = 5000;
    private static final long MAX_BYTES = 5L * 1024 * 1024;

    private final UserRepository users;
    private final UserAssociationRepository memberships;
    private final AssociationRepository associations;
    private final ObjectMapper mapper;
    private final Messages messages;
    private final DataReviewRepository reviews;

    public MemberTransferService(UserRepository users, UserAssociationRepository memberships,
            AssociationRepository associations, ObjectMapper mapper, Messages messages, DataReviewRepository reviews) {
        this.users = users;
        this.memberships = memberships;
        this.associations = associations;
        this.mapper = mapper;
        this.messages = messages;
        this.reviews = reviews;
    }

    public List<Map<String, String>> example() {
        return List.of(examples().get(0));
    }

    /** Worked examples: a full record, a person known only by email with two roles, a member who left. */
    public List<Map<String, String>> examples() {
        int year = LocalDate.now().getYear();
        return List.of(
                row(Map.of("first_name", "Mario", "last_name", "Rossi", "email", "mario.rossi@example.invalid",
                        "phone", "+39 333 000 0001", "tax_code", "RSSMRA80A01H501U", "birth_date", "1980-01-01",
                        "gender", "M", "membership_card_number", year + "-001", "role", "MEMBER", "status", "ACTIVE"),
                        Map.of("join_date", year + "-01-15", "expiration_date", year + "-12-31",
                                "notes", messages.get("transfer.exampleNote"), "birth_place", "Roma",
                                "address", "Via Roma 1", "city", "Roma", "zip_code", "00100")),
                row(Map.of("first_name", "Giulia", "last_name", "Bianchi", "email", "giulia.bianchi@example.invalid",
                        "role", "MEMBER,SECRETARY", "status", "ACTIVE", "join_date", (year - 1) + "-03-01",
                        "membership_card_number", (year - 1) + "-014"),
                        Map.of("notes", messages.get("transfer.exampleNote2"))),
                row(Map.of("first_name", "Luca", "last_name", "Verdi", "email", "luca.verdi@example.invalid",
                        "role", "MEMBER", "status", "RESIGNED", "join_date", (year - 3) + "-09-10",
                        "exit_date", (year - 1) + "-06-30", "exit_reason", messages.get("transfer.exampleExitReason")),
                        Map.of("notes", messages.get("transfer.exampleNote3"))));
    }

    private static Map<String, String> row(Map<String, String> first, Map<String, String> second) {
        Map<String, String> row = new LinkedHashMap<>();
        FIELDS.forEach(key -> row.put(key, first.getOrDefault(key, second.getOrDefault(key, ""))));
        return row;
    }

    @Transactional(readOnly = true)
    public List<Map<String, String>> exportRows(Long associationId) {
        // Anonymized people have nothing left to transfer (ADR-007): their rows would only be blank names.
        return memberships.findByAssociationId(associationId).stream()
                .filter(m -> m.getUser().getAnonymizedAt() == null).map(m -> {
            User u = m.getUser();
            Object[] values = {u.getFirstName(), u.getLastName(), u.getEmail(), u.getPhone(), u.getTaxCode(),
                u.getBirthDate(), u.getBirthPlace(), u.getGender(), u.getAddress(), u.getCity(), u.getZipCode(),
                m.getMembershipCardNumber(), m.getRole(), m.getStatus(), m.getJoinDate(), m.getExpirationDate(),
                m.getNotes(), m.getExitDate(), m.getExitReason()};
            Map<String, String> r = new LinkedHashMap<>();
            for (int i = 0; i < FIELDS.size(); i++) {
                r.put(FIELDS.get(i), Objects.toString(values[i], ""));
            }
            return r;
        }).toList();
    }

    /**
     * The file to download. The spreadsheet templates (.ods first, .xlsx too) have an
     * empty members sheet and the examples on a sheet of their own.
     */
    public byte[] serialize(List<Map<String, String>> rows, String format, boolean template) throws IOException {
        if ("ods".equals(format)) {
            return MemberSpreadsheetOds.write(FIELDS, template ? List.of() : rows, examples(), messages);
        }
        if ("xlsx".equals(format)) {
            return MemberWorkbook.write(FIELDS, template ? List.of() : rows, examples(), messages);
        }
        return serialize(rows, format).getBytes(StandardCharsets.UTF_8);
    }

    public String serialize(List<Map<String, String>> rows, String format) throws IOException {
        if ("json".equals(format)) {
            return mapper.writerWithDefaultPrettyPrinter()
                    .writeValueAsString(Map.of("formatVersion", 1, "entity", "members", "rows", rows));
        }
        if (!"csv".equals(format)) {
            throw new LocalizedException("transfer.unsupportedFormat");
        }
        StringWriter out = new StringWriter();
        try (CSVWriter writer = new CSVWriter(out, ';', CSVWriter.DEFAULT_QUOTE_CHARACTER,
                CSVWriter.DEFAULT_ESCAPE_CHARACTER, "\r\n")) {
            writer.writeNext(FIELDS.toArray(String[]::new));
            for (Map<String, String> row : rows) {
                writer.writeNext(FIELDS.stream().map(k -> spreadsheetSafe(row.getOrDefault(k, ""))).toArray(String[]::new));
            }
        }
        return "﻿" + out;
    }

    private static String spreadsheetSafe(String value) {
        return value.matches("(?s)^[\\s]*[=+@-].*") ? "'" + value : value;
    }

    public List<Map<String, String>> parse(MultipartFile file) throws Exception {
        if (file.isEmpty() || file.getSize() > MAX_BYTES) {
            throw new LocalizedException("transfer.fileSize");
        }
        String name = Objects.toString(file.getOriginalFilename(), "").toLowerCase(Locale.ROOT);
        List<Map<String, String>> rows;
        if (name.endsWith(".ods")) {
            rows = parseSpreadsheet(() -> MemberSpreadsheetOds.read(file.getBytes(), FIELDS));
        } else if (name.endsWith(".xlsx")) {
            rows = parseSpreadsheet(() -> MemberWorkbook.read(file.getBytes(), FIELDS));
        } else {
            String text = new String(file.getBytes(), StandardCharsets.UTF_8).replaceFirst("^\\uFEFF", "");
            rows = name.endsWith(".json") ? parseJson(text) : parseCsv(text);
        }
        if (rows.isEmpty() || rows.size() > MAX_ROWS) {
            throw new LocalizedException("transfer.rowLimit");
        }
        return rows;
    }

    private interface SpreadsheetReader {
        List<Map<String, String>> read() throws IOException;
    }

    private static List<Map<String, String>> parseSpreadsheet(SpreadsheetReader reader) {
        try {
            return reader.read();
        } catch (LocalizedException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            throw new LocalizedException("transfer.invalidFile");
        }
    }

    private List<Map<String, String>> parseJson(String text) throws IOException {
        JsonNode root = mapper.readTree(text);
        if (root.path("formatVersion").asInt() != 1 || !"members".equals(root.path("entity").asText())
                || !root.path("rows").isArray()) {
            throw new LocalizedException("transfer.invalidJson");
        }
        List<Map<String, String>> rows = new ArrayList<>();
        for (JsonNode node : root.path("rows")) {
            if (!node.isObject()) {
                throw new LocalizedException("transfer.rowNotObject");
            }
            Map<String, String> row = new LinkedHashMap<>();
            for (String field : FIELDS) {
                JsonNode value = node.get(field);
                if (value != null && !value.isNull() && !value.isTextual()) {
                    throw new LocalizedException("transfer.fieldNotText", field);
                }
                row.put(field, value == null || value.isNull() ? "" : value.asText());
            }
            rows.add(row);
        }
        return rows;
    }

    private static List<Map<String, String>> parseCsv(String text) throws Exception {
        String headerLine = text.lines().findFirst().orElse("");
        char separator = headerLine.contains(";") ? ';' : ',';
        List<Map<String, String>> rows = new ArrayList<>();
        try (CSVReader reader = new CSVReaderBuilder(new StringReader(text))
                .withCSVParser(new CSVParserBuilder().withSeparator(separator).build()).build()) {
            String[] header = reader.readNext();
            if (header == null) {
                throw new LocalizedException("transfer.missingHeader");
            }
            List<String> columns = Arrays.stream(header).map(s -> alias(s.trim().toLowerCase(Locale.ROOT))).toList();
            if (!columns.containsAll(List.of("first_name", "last_name"))) {
                throw new LocalizedException("transfer.requiredHeaders");
            }
            String[] values;
            while ((values = reader.readNext()) != null) {
                if (Arrays.stream(values).allMatch(String::isBlank)) {
                    continue;
                }
                if (values.length != columns.size()) {
                    throw new LocalizedException("transfer.columnCount", rows.size() + 2);
                }
                Map<String, String> row = new LinkedHashMap<>();
                for (int i = 0; i < values.length; i++) {
                    row.put(columns.get(i), values[i].replaceFirst("^'(?=\\s*[=+@-])", ""));
                }
                rows.add(row);
            }
        }
        return rows;
    }

    public static String alias(String key) {
        return switch (key) {
            case "nome" -> "first_name";
            case "cognome" -> "last_name";
            case "codice_fiscale", "fiscal_code" -> "tax_code";
            case "telefono" -> "phone";
            case "note" -> "notes";
            default -> key;
        };
    }

    private static String value(Map<String, String> row, String key) {
        String v = row.get(key);
        return v == null || v.isBlank() ? null : v.trim();
    }

    private static LocalDate date(Map<String, String> row, String key) {
        String v = value(row, key);
        try {
            return v == null ? null : LocalDate.parse(v);
        } catch (DateTimeParseException e) {
            throw new LocalizedException("transfer.invalidDate", key);
        }
    }

    private static String lower(String value) {
        return value.toLowerCase(Locale.ROOT);
    }

    // Only the tax code identifies a person on its own (ADR-015 §2). A shared
    // email is not proof: the row becomes a new person and the pair goes to
    // "Completa i dati", where the user decides.
    private User match(Map<String, String> row) {
        String tax = value(row, "tax_code");
        return tax == null ? null : users.findByTaxCode(tax.toUpperCase(Locale.ROOT)).orElse(null);
    }

    private List<User> sameEmail(Map<String, String> row) {
        String email = value(row, "email");
        if (email == null) {
            return List.of();
        }
        return users.findAll().stream()
                .filter(u -> u.getEmail() != null && u.getEmail().trim().equalsIgnoreCase(email))
                .toList();
    }

    /** Checks one row; throws a localized error naming the first problem. */
    public void validate(Map<String, String> r) {
        if (value(r, "first_name") == null || value(r, "last_name") == null) {
            throw new LocalizedException("transfer.nameRequired");
        }
        String email = value(r, "email");
        if (email != null && !email.matches("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")) {
            throw new LocalizedException("transfer.invalidEmail");
        }
        for (String field : List.of("birth_date", "join_date", "expiration_date", "exit_date")) {
            date(r, field);
        }
        String status = value(r, "status");
        if (status != null && !STATUSES.contains(status)) {
            throw new LocalizedException("transfer.invalidStatus");
        }
        String role = value(r, "role");
        if (role != null && !Arrays.stream(role.split(",")).map(String::trim).allMatch(ROLES::contains)) {
            throw new LocalizedException("transfer.invalidRole");
        }
        if (EXIT_STATUSES.contains(status) && value(r, "exit_date") == null) {
            throw new LocalizedException("transfer.exitDateRequired");
        }
    }

    /**
     * True when the row is already a member of the association: same tax code,
     * or (without tax code) same name with the same email or birth date. Such
     * rows are skipped, so importing a file twice adds nobody twice.
     */
    public boolean alreadyMember(Long associationId, Map<String, String> r) {
        User found = match(r);
        if (found != null) {
            return memberships.findByUserIdAndAssociationId(found.getId(), associationId).isPresent();
        }
        if (value(r, "tax_code") != null) {
            return false;
        }
        return memberships.findByAssociationId(associationId).stream()
                .map(UserAssociation::getUser)
                .anyMatch(u -> sameRow(u, r));
    }

    private static boolean sameRow(User u, Map<String, String> r) {
        if (!same(u.getFirstName(), value(r, "first_name")) || !same(u.getLastName(), value(r, "last_name"))) {
            return false;
        }
        boolean email = value(r, "email") != null && same(u.getEmail(), value(r, "email"));
        boolean birth = value(r, "birth_date") != null && u.getBirthDate() != null
                && u.getBirthDate().equals(date(r, "birth_date"));
        return email || birth;
    }

    private static boolean same(String a, String b) {
        return a != null && b != null && a.trim().equalsIgnoreCase(b.trim());
    }

    private static String rowKey(Map<String, String> r) {
        String tax = value(r, "tax_code");
        if (tax != null) {
            return "t:" + lower(tax);
        }
        String who = lower(value(r, "last_name") + "|" + value(r, "first_name"));
        if (value(r, "email") != null) {
            return "e:" + who + "|" + lower(value(r, "email"));
        }
        if (value(r, "birth_date") != null) {
            return "b:" + who + "|" + value(r, "birth_date");
        }
        return null;
    }

    /**
     * Enrols one checked row: the person (found by tax code, or new) gets a
     * membership. Returns true when a possible duplicate went to the review.
     */
    @Transactional
    public boolean enrol(Association association, Map<String, String> r) {
        User u = match(r);
        boolean review = false;
        if (u == null) {
            List<User> lookalikes = sameEmail(r);
            u = users.saveAndFlush(newPerson(r));
            for (User other : lookalikes) {
                DataReviewItem item = new DataReviewItem();
                item.setKind("POSSIBLE_DUPLICATE_PERSON");
                item.setEntityType("User");
                item.setEntityId(other.getId());
                item.setRelatedId(u.getId());
                item.setDetails("EMAIL " + lower(u.getEmail().trim()));
                item.setSource("IMPORT");
                reviews.save(item);
                review = true;
            }
        }
        UserAssociation m = new UserAssociation();
        m.setUser(u);
        m.setAssociation(association);
        m.setMembershipCardNumber(value(r, "membership_card_number"));
        m.setRole(Objects.requireNonNullElse(value(r, "role"), "MEMBER"));
        m.setJoinDate(date(r, "join_date"));
        m.setExpirationDate(date(r, "expiration_date"));
        m.setNotes(value(r, "notes"));
        String status = Objects.requireNonNullElse(value(r, "status"), "ACTIVE");
        // A member who already left is admitted first, then leaves: the register gets both dates.
        m.setStatus(EXIT_STATUSES.contains(status) ? "ACTIVE" : status);
        m = memberships.saveAndFlush(m);
        if (EXIT_STATUSES.contains(status)) {
            m.setStatus(status);
            m.setExitDate(date(r, "exit_date"));
            m.setExitReason(value(r, "exit_reason"));
            memberships.saveAndFlush(m);
        }
        return review;
    }

    private static User newPerson(Map<String, String> r) {
        User u = new User();
        u.setFirstName(value(r, "first_name"));
        u.setLastName(value(r, "last_name"));
        u.setEmail(value(r, "email"));
        String tax = value(r, "tax_code");
        u.setTaxCode(tax == null ? null : tax.toUpperCase(Locale.ROOT));
        u.setPhone(value(r, "phone"));
        u.setBirthDate(date(r, "birth_date"));
        u.setBirthPlace(value(r, "birth_place"));
        u.setGender(value(r, "gender"));
        u.setAddress(value(r, "address"));
        u.setCity(value(r, "city"));
        u.setZipCode(value(r, "zip_code"));
        return u;
    }

    @Transactional
    public Map<String, Object> importRows(Long associationId, List<Map<String, String>> rows, boolean preview) {
        Association association = associations.findById(associationId)
                .orElseThrow(() -> new LocalizedException("transfer.associationMissing"));
        List<String> errors = new ArrayList<>();
        Set<String> identities = new HashSet<>();
        Set<String> cards = new HashSet<>();
        List<Map<String, String>> accepted = new ArrayList<>();
        int skipped = 0;
        int toReview = 0;
        for (int i = 0; i < rows.size(); i++) {
            Map<String, String> r = rows.get(i);
            try {
                validate(r);
                String key = rowKey(r);
                boolean duplicate = key != null && !identities.add(key);
                if (duplicate || alreadyMember(associationId, r)) {
                    skipped++;
                } else {
                    // B-22: one card number per association, in the file and in the archive.
                    String card = value(r, "membership_card_number");
                    if (card != null && (!cards.add(card.trim().toUpperCase(java.util.Locale.ROOT))
                            || !memberships.findByCardNumber(associationId, card).isEmpty())) {
                        throw new LocalizedException("transfer.cardNumberInUse", card.trim());
                    }
                    accepted.add(r);
                    if (match(r) == null && !sameEmail(r).isEmpty()) {
                        toReview++;
                    }
                }
            } catch (Exception e) {
                errors.add(messages.get("import.row", i + 2, messages.describe(e)));
            }
        }
        if (!preview && !errors.isEmpty()) {
            throw new LocalizedException("error.rows", String.join("\n", errors));
        }
        if (!preview) {
            for (Map<String, String> r : accepted) {
                enrol(association, r);
            }
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalRows", rows.size());
        result.put("importedRows", accepted.size());
        result.put("skippedRows", skipped);
        result.put("reviewRows", toReview);
        result.put("errorRows", errors.size());
        result.put("errorsDetail", String.join("\n", errors));
        result.put("status", preview ? "PREVIEW" : "COMPLETED");
        return result;
    }
}
