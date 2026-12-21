package com.associago.suite;

import com.associago.compliance.AuditService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Events between the two apps (contract §3.5). Outbound: rows of {@code suite_outbox} delivered every minute,
 * waiting 1 minute after a failure and doubling up to 6 hours; after {@value #MAX_ATTEMPTS} failures a "Complete
 * the data" step lets someone try again. Inbound: the {@code event_key} makes a second delivery change nothing;
 * a type this version does not apply is kept in the inbox as IGNORED, never dropped.
 */
@Service
public class SuiteEvents {

    static final int MAX_ATTEMPTS = 10;
    static final Duration FIRST_WAIT = Duration.ofMinutes(1);
    static final Duration LONGEST_WAIT = Duration.ofHours(6);
    /** Inbound types applied in this version: each links a record of the other app to this association. */
    static final Set<String> APPLIED = Set.of("project.created", "report.published", "deliverable.completed");
    private static final Pattern KEY = Pattern.compile("^[a-z0-9_-]{1,32}:[a-z0-9_.]{1,64}:[A-Za-z0-9_-]{1,64}:[0-9]{1,18}$");
    private static final Pattern TYPE = Pattern.compile("^[a-z0-9_.]{1,64}$");
    private static final Pattern REF_ID = Pattern.compile("^[A-Za-z0-9_-]{1,191}$");

    private final JdbcTemplate jdbc;
    private final SuitePeers peers;
    private final SuitePeerClient client;
    private final AuditService audit;
    private final ObjectMapper json;
    private final Clock clock;

    @Autowired
    public SuiteEvents(JdbcTemplate jdbc, SuitePeers peers, SuitePeerClient client, AuditService audit, ObjectMapper json) {
        this(jdbc, peers, client, audit, json, Clock.systemUTC());
    }

    SuiteEvents(JdbcTemplate jdbc, SuitePeers peers, SuitePeerClient client, AuditService audit, ObjectMapper json,
                Clock clock) {
        this.jdbc = jdbc;
        this.peers = peers;
        this.client = client;
        this.audit = audit;
        this.json = json;
        this.clock = clock;
    }

    /**
     * Queues an event for the paired app of the association; nothing happens when the association is not paired.
     * The key is {@code associago:<type>:<entity id>:<version>}: the same version is queued once.
     */
    @Transactional
    public boolean publish(long associationId, String type, long entityId, long version, Map<String, Object> payload) {
        SuitePeer peer = peers.active(associationId).orElse(null);
        if (peer == null || !TYPE.matcher(type).matches()) {
            return false;
        }
        String key = SuitePairingService.APP + ":" + type + ":" + entityId + ":" + version;
        Integer queued = jdbc.queryForObject("SELECT COUNT(*) FROM suite_outbox WHERE peer_id = ? AND event_key = ?",
                Integer.class, peer.id(), key);
        if (queued != null && queued > 0) {
            return false;
        }
        LocalDateTime now = now();
        try {
            jdbc.update("INSERT INTO suite_outbox (peer_id, event_key, type, payload_json, created_at, next_attempt_at)"
                    + " VALUES (?, ?, ?, ?, ?, ?)", peer.id(), key, type, json.writeValueAsString(payload),
                    Timestamp.valueOf(now), Timestamp.valueOf(now));
            return true;
        } catch (DataIntegrityViolationException e) {
            return false;
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Suite payload not serializable", e);
        }
    }

    /** Delivers what is due; returns how many events the other app accepted. */
    @Scheduled(initialDelay = 60_000, fixedDelay = 60_000)
    public int deliverDue() {
        LocalDateTime now = now();
        List<Map<String, Object>> due = jdbc.queryForList("SELECT o.id, o.peer_id, o.event_key, o.type, o.payload_json,"
                + " o.created_at, o.attempts FROM suite_outbox o JOIN suite_peers p ON p.id = o.peer_id"
                + " WHERE o.delivered_at IS NULL AND o.attempts < ? AND o.next_attempt_at <= ? AND p.revoked_at IS NULL"
                + " ORDER BY o.id", MAX_ATTEMPTS, Timestamp.valueOf(now));
        int delivered = 0;
        for (Map<String, Object> row : due.size() > 100 ? due.subList(0, 100) : due) {
            if (deliver(row, now)) {
                delivered++;
            }
        }
        return delivered;
    }

    private boolean deliver(Map<String, Object> row, LocalDateTime now) {
        long id = ((Number) row.get("id")).longValue();
        SuitePeer peer = peers.find(((Number) row.get("peer_id")).longValue()).orElse(null);
        if (peer == null || peer.outboundToken() == null) {
            return false;
        }
        String error;
        try {
            Map<String, Object> event = new LinkedHashMap<>();
            event.put("schema", 1);
            event.put("event_key", row.get("event_key"));
            event.put("type", row.get("type"));
            event.put("occurred_at", SuiteRefs.iso(toTime(row.get("created_at"), now)));
            event.put("payload", json.readTree((String) row.get("payload_json")));
            SuitePeerClient.Reply reply = client.post(peer, "/events", event);
            if (reply.ok()) {
                jdbc.update("UPDATE suite_outbox SET delivered_at = ?, last_error = NULL WHERE id = ?", Timestamp.valueOf(now), id);
                return true;
            }
            error = "HTTP " + reply.status();
        } catch (SuitePeerClient.CertificateChangedException e) {
            error = "certificate changed";
        } catch (SuitePeerClient.UnreachableException | JsonProcessingException e) {
            error = "unreachable";
        }
        int attempts = ((Number) row.get("attempts")).intValue() + 1;
        Duration wait = FIRST_WAIT.multipliedBy(1L << Math.min(attempts - 1, 20));
        if (wait.compareTo(LONGEST_WAIT) > 0) {
            wait = LONGEST_WAIT;
        }
        jdbc.update("UPDATE suite_outbox SET attempts = ?, next_attempt_at = ?, last_error = ? WHERE id = ?",
                attempts, Timestamp.valueOf(now.plus(wait)), error, id);
        if (attempts >= MAX_ATTEMPTS) {
            jdbc.update("INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, details, source)"
                    + " VALUES (?, 'SUITE_EVENT_FAILED', 'SuiteOutbox', ?, ?, 'suite')", peer.associationId(), id,
                    row.get("type") + " → " + peer.label());
        }
        return false;
    }

    /** An event from the paired app. */
    @Transactional
    public Map<String, Object> receive(SuitePeer peer, JsonNode event) {
        String key = event == null ? "" : event.path("event_key").asText("");
        String type = event == null ? "" : event.path("type").asText("");
        if (event == null || event.path("schema").asInt(0) != 1 || !KEY.matcher(key).matches()
                || !key.startsWith(peer.app() + ":" + type + ":") || !TYPE.matcher(type).matches()) {
            throw new SuiteException(400, "SUITE_BAD_REQUEST", "suite.requestInvalid");
        }
        JsonNode payload = event.path("payload");
        Integer seen = jdbc.queryForObject("SELECT COUNT(*) FROM suite_inbox WHERE peer_id = ? AND event_key = ?",
                Integer.class, peer.id(), key);
        if (seen != null && seen > 0) {
            return Map.of("outcome", "DUPLICATE");
        }
        String outcome = APPLIED.contains(type) && apply(peer, payload) ? "APPLIED" : "IGNORED";
        jdbc.update("INSERT INTO suite_inbox (peer_id, event_key, type, payload_json, received_at, outcome)"
                + " VALUES (?, ?, ?, ?, ?, ?)", peer.id(), key, type, payload.toString(), Timestamp.valueOf(now()), outcome);
        if ("APPLIED".equals(outcome)) {
            audit.recordAs(null, peer.label(), peer.associationId(), "SUITE_EVENT", "SuitePeer", peer.id(), type);
        }
        return Map.of("outcome", outcome);
    }

    // project.created / report.published / deliverable.completed: every reference of the other app in payload.refs
    // goes into the cache of links, so the app can show it (code + label) and open it.
    private boolean apply(SuitePeer peer, JsonNode payload) {
        boolean any = false;
        JsonNode refs = payload.isArray() ? payload : payload.path("refs");
        for (JsonNode ref : refs) {
            if (ref.isObject() && peer.app().equals(ref.path("app").asText()) && TYPE.matcher(ref.path("type").asText()).matches()
                    && REF_ID.matcher(ref.path("id").asText()).matches() && !ref.path("label").asText("").isBlank()) {
                cache(peer, ref.path("type").asText(), ref.path("id").asText(), text(ref, "code"), ref.path("label").asText(),
                        text(ref, "state"));
                any = true;
            }
        }
        return any;
    }

    /** Stores or refreshes a reference of the other app; returns the link id. */
    long cache(SuitePeer peer, String type, String id, String code, String label, String state) {
        Timestamp now = Timestamp.valueOf(now());
        String shown = label.length() > 200 ? label.substring(0, 200) : label;
        String shownCode = code == null || code.length() <= 200 ? code : code.substring(0, 200);
        String shownState = state == null || state.length() <= 40 ? state : state.substring(0, 40);
        int updated = jdbc.update("UPDATE suite_links SET code = ?, label = ?, state = ?, cached_at = ? WHERE association_id = ?"
                + " AND peer_app = ? AND peer_type = ? AND peer_ref = ?", shownCode, shown, shownState, now,
                peer.associationId(), peer.app(), type, id);
        if (updated == 0) {
            jdbc.update("INSERT INTO suite_links (association_id, peer_app, peer_type, peer_ref, code, label, state, cached_at)"
                    + " VALUES (?, ?, ?, ?, ?, ?, ?, ?)", peer.associationId(), peer.app(), type, id, shownCode, shown,
                    shownState, now);
        }
        return jdbc.queryForObject("SELECT id FROM suite_links WHERE association_id = ? AND peer_app = ? AND peer_type = ?"
                + " AND peer_ref = ?", Long.class, peer.associationId(), peer.app(), type, id);
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isTextual() && !value.asText().isBlank() ? value.asText() : null;
    }

    private static LocalDateTime toTime(Object value, LocalDateTime fallback) {
        if (value instanceof Timestamp timestamp) {
            return timestamp.toLocalDateTime().withNano(0);
        }
        if (value instanceof LocalDateTime time) {
            return time.withNano(0);
        }
        return fallback;
    }

    private LocalDateTime now() {
        return LocalDateTime.now(clock.withZone(ZoneOffset.UTC)).withNano(0);
    }
}
