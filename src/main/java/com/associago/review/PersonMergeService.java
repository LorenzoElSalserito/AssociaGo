package com.associago.review;

import com.associago.shared.i18n.LocalizedException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Merges two records of the same person (ADR-015 §2): every reference to the
 * merged person moves to the survivor, blank survivor fields are filled from
 * the merged one, the merged record is kept as a snapshot in person_merges and
 * deleted. Everything happens in one transaction; any conflict undoes it all.
 */
@Service
public class PersonMergeService {

    // Append-only tables are never rewritten: the register keeps its snapshots,
    // the audit log loses the link through its own ON DELETE SET NULL.
    private static final Set<String> UNTOUCHED = Set.of("audit_log", "membership_register", "person_merges");
    // Columns that name a person without a declared foreign key (older schema).
    private static final List<String[]> UNDECLARED = List.of(
            new String[]{"member_user_map", "user_id"}, new String[]{"notifications", "user_id"},
            new String[]{"transactions", "created_by"}, new String[]{"inventory_items", "assigned_to"});
    private static final List<String> FILLABLE = List.of("email", "phone", "birth_date", "birth_place", "gender",
            "address", "city", "zip_code");

    private final JdbcTemplate jdbc;
    private final ObjectMapper mapper;

    public PersonMergeService(JdbcTemplate jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    @Transactional
    public Map<String, Object> merge(long survivorId, long mergedId, Long associationId) {
        if (survivorId == mergedId) {
            throw new LocalizedException("review.mergeSamePerson");
        }
        Map<String, Object> survivor = person(survivorId);
        Map<String, Object> merged = person(mergedId);
        String survivorTax = (String) survivor.get("tax_code");
        String mergedTax = (String) merged.get("tax_code");
        if (survivorTax != null && mergedTax != null && !survivorTax.equalsIgnoreCase(mergedTax)) {
            throw new LocalizedException("review.mergeTaxCodes");
        }
        List<String> shared = jdbc.queryForList(
                "SELECT a.name FROM user_associations x JOIN user_associations y ON y.association_id = x.association_id"
                        + " JOIN associations a ON a.id = x.association_id WHERE x.user_id = ? AND y.user_id = ?",
                String.class, survivorId, mergedId);
        if (!shared.isEmpty()) {
            throw new LocalizedException("review.mergeBothMembers", String.join(", ", shared));
        }

        int moved = 0;
        for (String[] reference : references()) {
            try {
                moved += jdbc.update("UPDATE " + reference[0] + " SET " + reference[1] + " = ? WHERE " + reference[1] + " = ?",
                        survivorId, mergedId);
            } catch (DataIntegrityViolationException e) {
                throw new LocalizedException("review.mergeConflict", reference[0]);
            }
        }
        for (String column : FILLABLE) {
            if (survivor.get(column) == null && merged.get(column) != null) {
                jdbc.update("UPDATE users SET " + column + " = ? WHERE id = ?", merged.get(column), survivorId);
            }
        }
        if (survivorTax == null && mergedTax != null) {
            jdbc.update("UPDATE users SET tax_code = NULL WHERE id = ?", mergedId);
            jdbc.update("UPDATE users SET tax_code = ? WHERE id = ?", mergedTax, survivorId);
        }
        jdbc.update("INSERT INTO person_merges (association_id, survivor_user_id, merged_user_id, snapshot) VALUES (?, ?, ?, ?)",
                associationId, survivorId, mergedId, json(merged));
        jdbc.update("DELETE FROM users WHERE id = ?", mergedId);
        jdbc.update("UPDATE data_review_items SET status = 'RESOLVED', resolution = 'MERGED', resolved_at = CURRENT_TIMESTAMP"
                + " WHERE status = 'OPEN' AND entity_type = 'User' AND (entity_id = ? OR related_id = ?)", mergedId, mergedId);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("survivorId", survivorId);
        result.put("mergedId", mergedId);
        result.put("movedReferences", moved);
        return result;
    }

    private Map<String, Object> person(long id) {
        List<Map<String, Object>> rows = jdbc.queryForList("SELECT * FROM users WHERE id = ?", id);
        if (rows.isEmpty()) {
            throw new LocalizedException("error.notFound");
        }
        Map<String, Object> row = new LinkedHashMap<>();
        rows.get(0).forEach((key, value) -> row.put(key.toLowerCase(Locale.ROOT), value));
        return row;
    }

    /** Every (table, column) whose foreign key points to users, read from the database itself. */
    private List<String[]> references() {
        List<String[]> references = new ArrayList<>();
        jdbc.execute((java.sql.Connection connection) -> {
            DatabaseMetaData meta = connection.getMetaData();
            try (ResultSet keys = meta.getExportedKeys(connection.getCatalog(), null, "users")) {
                while (keys.next()) {
                    String table = keys.getString("FKTABLE_NAME").toLowerCase(Locale.ROOT);
                    String column = keys.getString("FKCOLUMN_NAME").toLowerCase(Locale.ROOT);
                    if (!UNTOUCHED.contains(table) && !"users".equals(table)) {
                        references.add(new String[]{table, column});
                    }
                }
            }
            return null;
        });
        if (references.isEmpty()) {
            throw new IllegalStateException("No foreign keys to users found: merge refused");
        }
        for (String[] column : UNDECLARED) {
            if (references.stream().noneMatch(r -> r[0].equals(column[0]) && r[1].equals(column[1]))) {
                references.add(column);
            }
        }
        return references;
    }

    private String json(Map<String, Object> person) {
        try {
            Map<String, Object> copy = new LinkedHashMap<>(person);
            copy.replaceAll((key, value) -> value == null ? null : value.toString());
            return mapper.writeValueAsString(copy);
        } catch (JsonProcessingException e) {
            return null;
        }
    }
}
