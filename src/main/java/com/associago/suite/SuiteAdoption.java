package com.associago.suite;

import com.associago.shared.i18n.LocalizedException;
import com.fasterxml.jackson.databind.JsonNode;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The adoption wizard (owner decision of 2026-12-17): someone who already used LibrePM pairs it with AssociaGo,
 * and the records LibrePM kept on its own (stakeholders, sponsors, funding sources...) are proposed one by one in
 * "Complete the data" ({@code SUITE_LINK_PROPOSAL}): link to a person of the registry, or keep as a reference of
 * the other app. Nothing is merged or created on its own, nothing is lost. The types are whatever the other app
 * exports: none is written here.
 */
@Service
public class SuiteAdoption {

    static final int MAX_PAGES = 100;
    private static final Pattern TYPE = Pattern.compile("^[a-z0-9_.]{1,64}$");
    private static final Pattern REF_ID = Pattern.compile("^[A-Za-z0-9_-]{1,191}$");
    private static final Pattern MARKS = Pattern.compile("\\p{M}+");

    private final JdbcTemplate jdbc;
    private final SuitePeers peers;
    private final SuitePeerClient client;
    private final SuiteEvents events;

    public SuiteAdoption(JdbcTemplate jdbc, SuitePeers peers, SuitePeerClient client, SuiteEvents events) {
        this.jdbc = jdbc;
        this.peers = peers;
        this.client = client;
        this.events = events;
    }

    /** Reads every reference the other app exports, keeps it in the cache and counts them by type. */
    @Transactional
    public List<Map<String, Object>> fetchTypes(long associationId) {
        SuitePeer peer = peers.active(associationId).orElseThrow(() -> new LocalizedException("suite.notPaired"));
        String cursor = null;
        for (int page = 0; page < MAX_PAGES; page++) {
            String path = "/export/refs?limit=200" + (cursor == null ? "" : "&cursor=" + cursor);
            SuitePeerClient.Reply reply;
            try {
                reply = client.get(peer, path);
            } catch (SuitePeerClient.CertificateChangedException e) {
                throw new LocalizedException("suite.certificateChanged");
            } catch (SuitePeerClient.UnreachableException e) {
                throw new LocalizedException("suite.peerUnreachable");
            }
            if (!reply.ok() || reply.body() == null) {
                throw new LocalizedException(reply.status() == 401 ? "suite.peerRefused" : "suite.peerAnswerInvalid");
            }
            for (JsonNode item : reply.body().path("items")) {
                String type = item.path("type").asText("");
                String id = item.path("id").asText("");
                String label = item.path("label").asText("").trim();
                if (TYPE.matcher(type).matches() && REF_ID.matcher(id).matches() && !label.isEmpty()) {
                    events.cache(peer, type, id, text(item, "code"), label, text(item, "state"));
                }
            }
            JsonNode next = reply.body().path("next_cursor");
            if (!next.isTextual() || next.asText().isBlank() || !next.asText().matches("^[A-Za-z0-9_=-]{1,512}$")) {
                break;
            }
            cursor = next.asText();
        }
        return types(associationId, peer.app());
    }

    /** The other app's references in the cache, by type: how many, how many linked, how many proposed. */
    @Transactional(readOnly = true)
    public List<Map<String, Object>> types(long associationId, String app) {
        Map<String, Map<String, Object>> byType = new TreeMap<>();
        jdbc.query("SELECT l.peer_type, l.local_id, (SELECT COUNT(*) FROM data_review_items d WHERE d.kind = 'SUITE_LINK_PROPOSAL'"
                + " AND d.entity_id = l.id) AS proposed FROM suite_links l WHERE l.association_id = ? AND l.peer_app = ?", rs -> {
                    Map<String, Object> row = byType.computeIfAbsent(rs.getString("peer_type"), type -> {
                        Map<String, Object> fresh = new LinkedHashMap<>();
                        fresh.put("type", type);
                        fresh.put("count", 0);
                        fresh.put("linked", 0);
                        fresh.put("proposed", 0);
                        return fresh;
                    });
                    row.merge("count", 1, (a, b) -> (Integer) a + (Integer) b);
                    if (rs.getObject("local_id") != null) {
                        row.merge("linked", 1, (a, b) -> (Integer) a + (Integer) b);
                    }
                    if (rs.getInt("proposed") > 0) {
                        row.merge("proposed", 1, (a, b) -> (Integer) a + (Integer) b);
                    }
                }, associationId, app);
        return new ArrayList<>(byType.values());
    }

    /**
     * One "Complete the data" step for each reference of the chosen types that is neither linked nor proposed yet,
     * with the person of this association whose name matches exactly, when there is just one.
     */
    @Transactional
    public Map<String, Object> propose(long associationId, List<String> types) {
        SuitePeer peer = peers.active(associationId).orElseThrow(() -> new LocalizedException("suite.notPaired"));
        Set<String> wanted = types == null ? Set.of() : Set.copyOf(types);
        if (wanted.isEmpty()) {
            throw new LocalizedException("suite.noTypesChosen");
        }
        Map<String, List<Long>> people = people(associationId);
        int proposals = 0;
        int matched = 0;
        for (Map<String, Object> link : jdbc.queryForList("SELECT l.id, l.peer_type, l.label, l.code FROM suite_links l"
                + " WHERE l.association_id = ? AND l.peer_app = ? AND l.local_id IS NULL AND NOT EXISTS (SELECT 1"
                + " FROM data_review_items d WHERE d.kind = 'SUITE_LINK_PROPOSAL' AND d.entity_id = l.id)"
                + " ORDER BY l.label", associationId, peer.app())) {
            String type = (String) link.get("peer_type");
            if (!wanted.contains(type)) {
                continue;
            }
            List<Long> candidates = people.getOrDefault(normalize((String) link.get("label")), List.of());
            Long match = candidates.size() == 1 ? candidates.get(0) : null;
            jdbc.update("INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)"
                    + " VALUES (?, 'SUITE_LINK_PROPOSAL', 'SuiteLink', ?, ?, ?, 'suite')", associationId,
                    ((Number) link.get("id")).longValue(), match, type);
            proposals++;
            if (match != null) {
                matched++;
            }
        }
        return Map.of("proposals", proposals, "matched", matched);
    }

    // Persons of this association (members, volunteers) by normalized "last first" and "first last".
    private Map<String, List<Long>> people(long associationId) {
        Map<String, List<Long>> byName = new HashMap<>();
        jdbc.query("SELECT DISTINCT u.id, u.first_name, u.last_name FROM users u WHERE u.anonymized_at IS NULL AND u.id IN"
                + " (SELECT user_id FROM user_associations WHERE association_id = ?"
                + " UNION SELECT user_id FROM volunteers WHERE association_id = ? AND user_id IS NOT NULL)", rs -> {
                    String first = rs.getString("first_name") == null ? "" : rs.getString("first_name");
                    String last = rs.getString("last_name") == null ? "" : rs.getString("last_name");
                    long id = rs.getLong("id");
                    for (String key : Set.of(normalize(last + " " + first), normalize(first + " " + last))) {
                        if (!key.isEmpty()) {
                            List<Long> ids = byName.computeIfAbsent(key, k -> new ArrayList<>());
                            if (!ids.contains(id)) {
                                ids.add(id);
                            }
                        }
                    }
                }, associationId, associationId);
        return byName;
    }

    static String normalize(String text) {
        if (text == null) {
            return "";
        }
        String plain = MARKS.matcher(Normalizer.normalize(text, Normalizer.Form.NFD)).replaceAll("");
        return plain.toLowerCase(Locale.ROOT).replaceAll("[^\\p{L}\\p{N}]+", " ").trim();
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isTextual() && !value.asText().isBlank() ? value.asText() : null;
    }
}
