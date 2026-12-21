package com.associago.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.IntFunction;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * A database of the oldest released version (0.1.2, schema V32), with rows in every table,
 * is upgraded to the current schema: nothing may be lost. A row either keeps every value,
 * or the change is a declared conversion, or the row is set aside whole in parked_rows and
 * listed in data_review_items for the guided review.
 */
class UpgradeFromOldestReleaseTests {

    /** Schema of the oldest release users may still have (0.1.2). */
    private static final String OLDEST_RELEASED_SCHEMA = "32";
    private static final int ROWS = 3;
    /** Conversions that move a value on purpose: attendance now points to the person (V46, single registry). */
    private static final Map<String, String> MOVED_COLUMNS = Map.of("attendance_records.member_id", "user_id");

    private static final ObjectMapper JSON = new ObjectMapper();

    private record Snapshot(List<String> columns, Map<Object, Map<String, Object>> rows) { }

    @Test
    void coherentDataKeepsEveryRowAndValue(@TempDir Path dir) {
        JdbcTemplate jdbc = jdbc(dir);
        Map<String, Snapshot> before = fillOldestRelease(jdbc, i -> i);

        migrateToCurrent(jdbc);

        assertThat(count(jdbc, "parked_rows")).as("nothing set aside").isZero();
        for (var table : before.entrySet()) {
            Map<Object, Map<String, Object>> after = rows(jdbc, table.getKey());
            // Rows may be added (V46 makes a person of every legacy member), never removed.
            assertThat(after.keySet()).as(table.getKey()).containsAll(table.getValue().rows().keySet());
            for (var row : table.getValue().rows().entrySet()) {
                Map<String, Object> now = after.get(row.getKey());
                for (String column : table.getValue().columns()) {
                    String moved = MOVED_COLUMNS.get(table.getKey() + "." + column);
                    if (moved != null) {
                        assertThat(now.get(moved)).as("%s.%s moved to %s", table.getKey(), column, moved).isNotNull();
                        continue;
                    }
                    assertThat(now).as("%s keeps column %s", table.getKey(), column).containsKey(column);
                    assertThat(text(now.get(column))).as("%s #%s %s", table.getKey(), row.getKey(), column)
                            .isEqualTo(text(row.getValue().get(column)));
                }
            }
        }
    }

    @Test
    void brokenReferencesAreParkedOrReviewedNeverLost(@TempDir Path dir) throws Exception {
        JdbcTemplate jdbc = jdbc(dir);
        // The last row of every table points to rows that do not exist.
        Map<String, Snapshot> before = fillOldestRelease(jdbc, i -> i == ROWS ? 100 + i : i);

        migrateToCurrent(jdbc);

        List<String> problems = new ArrayList<>();
        for (var table : before.entrySet()) {
            String name = table.getKey();
            Map<Object, Map<String, Object>> after = rows(jdbc, name);
            for (var row : table.getValue().rows().entrySet()) {
                Map<String, Object> now = after.get(row.getKey());
                if (now == null) {
                    checkParked(jdbc, name, row.getKey(), row.getValue(), problems);
                    continue;
                }
                for (String column : table.getValue().columns()) {
                    if (MOVED_COLUMNS.containsKey(name + "." + column) || Objects.equals(text(now.get(column)), text(row.getValue().get(column)))) {
                        continue;
                    }
                    boolean cleared = now.get(column) == null;
                    if (!cleared || !reviewed(jdbc, name, row.getKey())) {
                        problems.add(name + " #" + row.getKey() + " " + column + ": " + row.getValue().get(column) + " -> " + now.get(column) + " without review");
                    }
                }
            }
        }
        assertThat(problems).isEmpty();
        assertThat(count(jdbc, "parked_rows")).as("the broken rows are set aside, not dropped").isPositive();
    }

    private static void checkParked(JdbcTemplate jdbc, String table, Object id, Map<String, Object> old, List<String> problems) throws Exception {
        List<String> data = jdbc.queryForList("SELECT data FROM parked_rows WHERE table_name = ? AND row_id = ?", String.class, table, id);
        if (data.size() != 1) {
            problems.add(table + " #" + id + " is gone and not parked");
            return;
        }
        JsonNode parked = JSON.readTree(data.get(0));
        for (var value : old.entrySet()) {
            JsonNode kept = parked.get(value.getKey());
            String keptText = kept == null || kept.isNull() ? null : kept.asText();
            if (!Objects.equals(keptText, text(value.getValue()))) {
                problems.add(table + " #" + id + " parked without " + value.getKey());
            }
        }
        if (count(jdbc, "data_review_items WHERE kind = 'PARKED_ROW' AND entity_type = '" + table + "' AND entity_id = " + id) != 1) {
            problems.add(table + " #" + id + " parked but not listed for review");
        }
    }

    /** A review item about this row: its entity type is the table or its entity name (assemblies, Volunteer). */
    private static boolean reviewed(JdbcTemplate jdbc, String table, Object id) {
        String singular = table.endsWith("ies") ? table.substring(0, table.length() - 3) + "y" : table.replaceAll("s$", "");
        return jdbc.queryForObject(
                "SELECT count(*) FROM data_review_items WHERE entity_id = ? AND lower(replace(entity_type, '_', '')) IN (?, ?)",
                Integer.class, id, table.replace("_", ""), singular.replace("_", "")) > 0;
    }

    /** Builds the oldest released schema and puts ROWS rows in every table; references use {@code reference}. */
    private static Map<String, Snapshot> fillOldestRelease(JdbcTemplate jdbc, IntFunction<Integer> reference) {
        flyway(jdbc, OLDEST_RELEASED_SCHEMA).migrate();
        Map<String, Snapshot> before = new LinkedHashMap<>();
        for (String table : tables(jdbc)) {
            List<Map<String, Object>> info = jdbc.queryForList("PRAGMA table_info(\"" + table + "\")");
            List<String> columns = info.stream().map(c -> (String) c.get("name")).toList();
            String sql = "INSERT INTO \"" + table + "\" (\"" + String.join("\", \"", columns) + "\") VALUES ("
                    + String.join(", ", columns.stream().map(c -> "?").toList()) + ")";
            for (int i = 1; i <= ROWS; i++) {
                final int n = i;
                jdbc.update(sql, info.stream().map(c -> value(table, (String) c.get("name"), (String) c.get("type"), n, reference)).toArray());
            }
            before.put(table, new Snapshot(columns, rows(jdbc, table)));
        }
        assertThat(before).as("tables of the oldest release").hasSizeGreaterThan(50);
        return before;
    }

    private static Object value(String table, String column, String declared, int i, IntFunction<Integer> reference) {
        String name = column.toLowerCase(Locale.ROOT);
        String type = declared == null ? "" : declared.toUpperCase(Locale.ROOT);
        if (name.equals("id")) { return i; }
        if (name.endsWith("_id")) { return reference.apply(i); }
        if (type.contains("BOOL") || name.startsWith("is_") || name.startsWith("has_")) { return 1; }
        if (type.contains("INT")) { return i; }
        if (type.contains("REAL") || type.contains("DEC") || type.contains("NUM") || type.contains("FLOA") || type.contains("DOUB")) { return 10.5 + i; }
        if (type.contains("DATETIME") || type.contains("TIMESTAMP")) { return "2025-0" + i + "-1" + i + " 10:00:00"; }
        if (type.contains("DATE")) { return "2025-0" + i + "-1" + i; }
        if (type.contains("TIME")) { return "1" + i + ":00:00"; }
        return table + "." + column + "." + i;
    }

    private static void migrateToCurrent(JdbcTemplate jdbc) {
        var result = flyway(jdbc, null).migrate();
        assertThat(result.success).isTrue();
        assertThat(result.migrationsExecuted).isPositive();
    }

    private static Flyway flyway(JdbcTemplate jdbc, String target) {
        var configuration = Flyway.configure().dataSource(jdbc.getDataSource()).locations("classpath:db/migration").baselineOnMigrate(true);
        if (target != null) { configuration.target(target); }
        return configuration.load();
    }

    private static JdbcTemplate jdbc(Path dir) {
        return new JdbcTemplate(new SingleConnectionDataSource("jdbc:sqlite:" + dir.resolve("associago.db").toAbsolutePath(), true));
    }

    private static List<String> tables(JdbcTemplate jdbc) {
        return jdbc.queryForList("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' "
                + "AND name <> 'flyway_schema_history' ORDER BY name", String.class);
    }

    private static Map<Object, Map<String, Object>> rows(JdbcTemplate jdbc, String table) {
        Map<Object, Map<String, Object>> rows = new LinkedHashMap<>();
        for (Map<String, Object> row : jdbc.queryForList("SELECT * FROM \"" + table + "\"")) {
            rows.put(text(row.get("id")), row);
        }
        return rows;
    }

    private static int count(JdbcTemplate jdbc, String from) {
        return jdbc.queryForObject("SELECT count(*) FROM " + from, Integer.class);
    }

    private static String text(Object value) {
        return value == null ? null : String.valueOf(value);
    }
}
