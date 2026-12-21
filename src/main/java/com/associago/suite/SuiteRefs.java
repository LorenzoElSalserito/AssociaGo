package com.associago.suite;

import java.nio.charset.StandardCharsets;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The suite references of one association (contract §3.1, §3.4): {id, code, label, state} and nothing else.
 * Codes come from real data only (card number, "Mov. n. {id}", certificate number, inventory code); labels are
 * display text. Tax codes, birth dates, contact details, IBANs and health data never leave this class.
 */
@Service
public class SuiteRefs {

    /** Types AssociaGo exposes (closed vocabulary of the suite contract). */
    public static final List<String> TYPES = List.of("member", "volunteer", "event", "activity", "assembly",
            "transaction", "inventory_item", "certificate");
    static final int SEARCH_LIMIT = 20;
    static final int EXPORT_LIMIT = 200;

    /** One reference with the time it last changed (UTC). */
    public record Ref(String type, String id, String code, String label, String state, LocalDateTime updatedAt) {
    }

    /** A dated item of the agenda. */
    public record Dated(Ref ref, LocalDate date, LocalDate endDate, String kind) {
    }

    private final JdbcTemplate jdbc;

    public SuiteRefs(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /** The JSON a reference travels as (schema 1). */
    public static Map<String, Object> json(Ref ref) {
        Map<String, Object> json = new LinkedHashMap<>();
        json.put("schema", 1);
        json.put("app", SuitePairingService.APP);
        json.put("type", ref.type());
        json.put("id", ref.id());
        json.put("code", ref.code());
        json.put("label", ref.label());
        json.put("state", ref.state());
        json.put("url", "associago://open/" + ref.type() + "/" + ref.id());
        return json;
    }

    @Transactional(readOnly = true)
    public Optional<Ref> find(long associationId, String type, String id) {
        if (!TYPES.contains(type) || id == null || !id.matches("^[0-9]{1,18}$")) {
            return Optional.empty();
        }
        long key = Long.parseLong(id);
        return rows(associationId, type, key).stream().findFirst();
    }

    /** Up to 20 references whose label or code contains the text, in the given types (all when empty). */
    @Transactional(readOnly = true)
    public List<Ref> search(long associationId, String query, List<String> types) {
        String text = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        if (text.isEmpty()) {
            return List.of();
        }
        List<Ref> found = new ArrayList<>();
        for (String type : wanted(types)) {
            for (Ref ref : rows(associationId, type, null)) {
                if (contains(ref.label(), text) || contains(ref.code(), text)) {
                    found.add(ref);
                }
            }
        }
        found.sort(Comparator.comparing((Ref ref) -> !startsWith(ref.label(), text)).thenComparing(Ref::label,
                String.CASE_INSENSITIVE_ORDER));
        return found.size() > SEARCH_LIMIT ? found.subList(0, SEARCH_LIMIT) : found;
    }

    /** One page of the export: ordered by (updated_at, type, id), after the cursor, changed since the given time. */
    @Transactional(readOnly = true)
    public Map<String, Object> export(long associationId, List<String> types, String cursor, Integer limit,
                                      String updatedSince) {
        int size = limit == null || limit < 1 ? EXPORT_LIMIT : Math.min(limit, EXPORT_LIMIT);
        LocalDateTime since = updatedSince == null || updatedSince.isBlank() ? null : instant(updatedSince);
        String[] after = cursor == null || cursor.isBlank() ? null : decode(cursor);
        List<Ref> all = new ArrayList<>();
        for (String type : wanted(types)) {
            for (Ref ref : rows(associationId, type, null)) {
                if (since == null || ref.updatedAt().isAfter(since)) {
                    all.add(ref);
                }
            }
        }
        Comparator<Ref> order = Comparator.comparing(Ref::updatedAt).thenComparing(Ref::type)
                .thenComparing(ref -> Long.parseLong(ref.id()));
        all.sort(order);
        List<Map<String, Object>> items = new ArrayList<>();
        Ref last = null;
        boolean more = false;
        for (Ref ref : all) {
            if (after != null && !beyond(ref, after)) {
                continue;
            }
            if (items.size() == size) {
                more = true;
                break;
            }
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("type", ref.type());
            item.put("id", ref.id());
            item.put("code", ref.code());
            item.put("label", ref.label());
            item.put("state", ref.state());
            item.put("updated_at", iso(ref.updatedAt()));
            items.add(item);
            last = ref;
        }
        Map<String, Object> page = new LinkedHashMap<>();
        page.put("items", items);
        page.put("next_cursor", more && last != null ? encode(last) : null);
        return page;
    }

    /**
     * Events and assemblies of the association between two days (inclusive). Dates are compared here, not in SQL:
     * stored timestamps differ in form between databases and between the versions that wrote them.
     */
    @Transactional(readOnly = true)
    public List<Dated> agenda(long associationId, LocalDate from, LocalDate to) {
        List<Dated> items = new ArrayList<>();
        jdbc.query("SELECT id, name, status, start_datetime, end_datetime, created_at, updated_at FROM events"
                + " WHERE association_id = ?", rs -> {
                    Timestamp starts = rs.getTimestamp("start_datetime");
                    LocalDate day = starts == null ? null : starts.toLocalDateTime().toLocalDate();
                    if (day != null && !day.isBefore(from) && !day.isAfter(to)) {
                        Timestamp ends = rs.getTimestamp("end_datetime");
                        items.add(new Dated(new Ref("event", rs.getString("id"), null, rs.getString("name"),
                                rs.getString("status"), changed(rs)), day,
                                ends == null ? null : ends.toLocalDateTime().toLocalDate(), "event"));
                    }
                }, associationId);
        jdbc.query("SELECT id, title, status, date, created_at, updated_at FROM assemblies WHERE association_id = ?", rs -> {
            Timestamp when = rs.getTimestamp("date");
            LocalDate day = when == null ? null : when.toLocalDateTime().toLocalDate();
            if (day != null && !day.isBefore(from) && !day.isAfter(to)) {
                items.add(new Dated(new Ref("assembly", rs.getString("id"), null, rs.getString("title"),
                        rs.getString("status"), changed(rs)), day, null, "assembly"));
            }
        }, associationId);
        items.sort(Comparator.comparing(Dated::date).thenComparing(item -> item.ref().label(), String.CASE_INSENSITIVE_ORDER));
        return items;
    }

    public static String iso(LocalDateTime time) {
        return time.atOffset(ZoneOffset.UTC).format(DateTimeFormatter.ISO_OFFSET_DATE_TIME);
    }

    private static List<String> wanted(List<String> types) {
        if (types == null || types.isEmpty()) {
            return TYPES;
        }
        Set<String> asked = Set.copyOf(types);
        return TYPES.stream().filter(asked::contains).toList();
    }

    // Each query names its columns: nothing outside {id, code, label, state, times} is ever read.
    private List<Ref> rows(long associationId, String type, Long id) {
        String one = id == null ? "" : " AND x.id = ?";
        Object[] args = id == null ? new Object[] {associationId} : new Object[] {associationId, id};
        return switch (type) {
            case "member" -> jdbc.query("SELECT x.id, x.membership_card_number, u.last_name, u.first_name, x.status,"
                    + " x.created_at, x.updated_at FROM user_associations x JOIN users u ON u.id = x.user_id"
                    + " WHERE x.association_id = ?" + one, (rs, i) -> new Ref(type, rs.getString("id"),
                    rs.getString("membership_card_number"), person(rs), rs.getString("status"), changed(rs)), args);
            case "volunteer" -> jdbc.query("SELECT x.id, u.last_name, u.first_name, x.status, x.created_at, x.updated_at"
                    + " FROM volunteers x JOIN users u ON u.id = x.user_id WHERE x.association_id = ?" + one,
                    (rs, i) -> new Ref(type, rs.getString("id"), null, person(rs), rs.getString("status"), changed(rs)), args);
            case "event" -> jdbc.query("SELECT x.id, x.name, x.status, x.created_at, x.updated_at FROM events x"
                    + " WHERE x.association_id = ?" + one, (rs, i) -> new Ref(type, rs.getString("id"), null,
                    rs.getString("name"), rs.getString("status"), changed(rs)), args);
            case "activity" -> jdbc.query("SELECT x.id, x.name, x.is_active, x.created_at, x.updated_at FROM activities x"
                    + " WHERE x.association_id = ?" + one, (rs, i) -> new Ref(type, rs.getString("id"), null,
                    rs.getString("name"), rs.getBoolean("is_active") ? "ACTIVE" : "INACTIVE", changed(rs)), args);
            case "assembly" -> jdbc.query("SELECT x.id, x.title, x.status, x.created_at, x.updated_at FROM assemblies x"
                    + " WHERE x.association_id = ?" + one, (rs, i) -> new Ref(type, rs.getString("id"), null,
                    rs.getString("title"), rs.getString("status"), changed(rs)), args);
            case "transaction" -> jdbc.query("SELECT x.id, x.description, x.type, x.created_at, x.updated_at"
                    + " FROM transactions x WHERE x.association_id = ?" + one, (rs, i) -> new Ref(type, rs.getString("id"),
                    "Mov. n. " + rs.getString("id"), shorten(rs.getString("description"), rs.getString("type")),
                    rs.getString("type"), changed(rs)), args);
            case "inventory_item" -> jdbc.query("SELECT x.id, x.inventory_code, x.name, x.status, x.created_at, x.updated_at"
                    + " FROM inventory_items x WHERE x.association_id = ?" + one, (rs, i) -> new Ref(type,
                    rs.getString("id"), rs.getString("inventory_code"), rs.getString("name"), rs.getString("status"),
                    changed(rs)), args);
            case "certificate" -> jdbc.query("SELECT x.id, x.certificate_number, x.title, x.status, x.created_at,"
                    + " x.created_at AS updated_at FROM issued_certificates x WHERE x.association_id = ?" + one,
                    (rs, i) -> new Ref(type, rs.getString("id"), rs.getString("certificate_number"),
                    rs.getString("title"), rs.getString("status"), changed(rs)), args);
            default -> List.of();
        };
    }

    private static String person(ResultSet rs) throws SQLException {
        String first = rs.getString("first_name");
        String last = rs.getString("last_name");
        return ((last == null ? "" : last) + " " + (first == null ? "" : first)).trim();
    }

    private static String shorten(String text, String fallback) {
        String value = text == null || text.isBlank() ? fallback : text.trim();
        return value == null ? "" : value.substring(0, Math.min(200, value.length()));
    }

    private static LocalDateTime changed(ResultSet rs) throws SQLException {
        Timestamp updated = rs.getTimestamp("updated_at");
        Timestamp created = rs.getTimestamp("created_at");
        Timestamp value = updated != null ? updated : created;
        return value == null ? LocalDateTime.of(1970, 1, 1, 0, 0) : value.toLocalDateTime().withNano(0);
    }

    private static boolean contains(String value, String text) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(text);
    }

    private static boolean startsWith(String value, String text) {
        return value != null && value.toLowerCase(Locale.ROOT).startsWith(text);
    }

    private static LocalDateTime instant(String text) {
        try {
            return java.time.OffsetDateTime.parse(text).withOffsetSameInstant(ZoneOffset.UTC).toLocalDateTime();
        } catch (DateTimeParseException e) {
            throw new SuiteException(400, "SUITE_BAD_REQUEST", "suite.requestInvalid");
        }
    }

    private static String encode(Ref ref) {
        String raw = iso(ref.updatedAt()) + "|" + ref.type() + "|" + ref.id();
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw.getBytes(StandardCharsets.UTF_8));
    }

    private static String[] decode(String cursor) {
        try {
            String[] parts = new String(Base64.getUrlDecoder().decode(cursor), StandardCharsets.UTF_8).split("\\|", -1);
            if (parts.length != 3 || !parts[2].matches("^[0-9]{1,18}$")) {
                throw new IllegalArgumentException(cursor);
            }
            instant(parts[0]);
            return parts;
        } catch (IllegalArgumentException e) {
            throw new SuiteException(400, "SUITE_BAD_REQUEST", "suite.requestInvalid");
        }
    }

    // Strictly after the cursor in the export order.
    private static boolean beyond(Ref ref, String[] after) {
        int time = ref.updatedAt().compareTo(instant(after[0]));
        if (time != 0) {
            return time > 0;
        }
        int type = ref.type().compareTo(after[1]);
        if (type != 0) {
            return type > 0;
        }
        return Long.parseLong(ref.id()) > Long.parseLong(after[2]);
    }
}
