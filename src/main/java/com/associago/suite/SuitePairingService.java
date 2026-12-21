package com.associago.suite;

import com.associago.association.repository.AssociationRepository;
import com.associago.compliance.AuditService;
import com.associago.shared.i18n.LocalizedException;
import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Pairing with the other app of the suite (contract §3.3). The app that shows the code waits; the app where the
 * code is typed calls the other one ({@code POST /api/suite/v1/pair}) and both exchange a token for the
 * direction they will be called in. Codes: 8 characters, 5 minutes, one use, stored as SHA-256; five wrong codes
 * in five minutes stop pairing for five minutes and void the open codes. On the local network (contract INT2) the
 * pairing also exchanges the fingerprints of the two certificates, which each side pins for its calls.
 */
@Service
public class SuitePairingService {

    public static final String APP = "associago";
    static final Duration CODE_LIFETIME = Duration.ofMinutes(5);
    static final int MAX_FAILURES = 5;
    private static final Pattern APP_NAME = Pattern.compile("^[a-z0-9_-]{1,32}$");
    private static final int MIN_TOKEN = 32;
    private static final int MAX_TOKEN = 512;

    /** What the app that typed the code sends; {@code certFingerprint} only on the local network. */
    public record PairRequest(Integer schema, String code, String app, String label, String suiteBaseUrl, String token,
                              String certFingerprint) {
    }

    /**
     * A code to show, with its expiry (UTC); while the local network is on, also the address the other app calls
     * there and this installation's fingerprint in groups of four, for the person to compare.
     */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record PairingCode(String code, String expiresAt, String lanBaseUrl, String certFingerprint) {
    }

    private final JdbcTemplate jdbc;
    private final SuitePeers peers;
    private final SuitePeerClient client;
    private final AssociationRepository associations;
    private final AuditService audit;
    private final Environment environment;
    private final SuiteLan lan;
    private final SuiteLanAddresses lanAddresses;
    private final Clock clock;
    private final Deque<LocalDateTime> failures = new ArrayDeque<>();

    @Autowired
    public SuitePairingService(JdbcTemplate jdbc, SuitePeers peers, SuitePeerClient client,
                               AssociationRepository associations, AuditService audit, Environment environment,
                               SuiteLan lan, SuiteLanAddresses lanAddresses) {
        this(jdbc, peers, client, associations, audit, environment, lan, lanAddresses, Clock.systemUTC());
    }

    SuitePairingService(JdbcTemplate jdbc, SuitePeers peers, SuitePeerClient client, AssociationRepository associations,
                        AuditService audit, Environment environment, SuiteLan lan, SuiteLanAddresses lanAddresses,
                        Clock clock) {
        this.jdbc = jdbc;
        this.peers = peers;
        this.client = client;
        this.associations = associations;
        this.audit = audit;
        this.environment = environment;
        this.lan = lan;
        this.lanAddresses = lanAddresses;
        this.clock = clock;
    }

    /** A new code for the association; older open codes of the association stop working. */
    @Transactional
    public PairingCode newCode(long associationId) {
        LocalDateTime now = now();
        jdbc.update("UPDATE suite_pairing_codes SET used_at = ? WHERE association_id = ? AND used_at IS NULL",
                Timestamp.valueOf(now), associationId);
        jdbc.update("DELETE FROM suite_pairing_codes WHERE expires_at < ?", Timestamp.valueOf(now.minusDays(1)));
        String code = SuiteCrypto.code();
        LocalDateTime expires = now.plus(CODE_LIFETIME);
        jdbc.update("INSERT INTO suite_pairing_codes (association_id, code_hash, expires_at, created_at) VALUES (?, ?, ?, ?)",
                associationId, SuiteCrypto.sha256(code), Timestamp.valueOf(expires), Timestamp.valueOf(now));
        String lanBaseUrl = lan.baseUrl();
        return new PairingCode(code, SuiteRefs.iso(expires), lanBaseUrl,
                lanBaseUrl == null ? null : SuiteCertificate.grouped(lan.fingerprint()));
    }

    /** Whether a code shown here is still open: {@code POST /pair} on the local network answers only then. */
    public boolean codeOpen() {
        Long open = jdbc.queryForObject("SELECT COUNT(*) FROM suite_pairing_codes WHERE used_at IS NULL AND expires_at > ?",
                Long.class, Timestamp.valueOf(now()));
        return open != null && open > 0;
    }

    /** The other app typed a code shown here, on this computer. */
    public Map<String, Object> accept(PairRequest request) {
        return accept(request, false);
    }

    /**
     * The other app typed a code shown here: checks it, records the pairing and answers with this side's token. On
     * the local network ({@code onLan}) the other app also sends its certificate's fingerprint, pinned here, and the
     * answer carries this installation's one.
     */
    @Transactional(noRollbackFor = SuiteException.class)
    public Map<String, Object> accept(PairRequest request, boolean onLan) {
        LocalDateTime now = now();
        if (blocked(now)) {
            throw new SuiteException(429, "SUITE_PAIRING_LOCKED", "suite.pairingLocked");
        }
        if (request == null || request.schema() == null || request.schema() != 1 || request.app() == null
                || !APP_NAME.matcher(request.app()).matches() || APP.equals(request.app())
                || request.label() == null || request.label().isBlank() || request.label().length() > 200
                || request.token() == null || request.token().length() < MIN_TOKEN || request.token().length() > MAX_TOKEN) {
            throw new SuiteException(400, "SUITE_PAIRING_REQUEST", "suite.pairingRequestInvalid");
        }
        String fingerprint = onLan ? SuiteCertificate.normalize(request.certFingerprint()) : null;
        String own = onLan ? lan.fingerprint() : null;
        if (onLan && (fingerprint == null || own == null)) {
            throw new SuiteException(400, "SUITE_PAIRING_REQUEST", "suite.pairingRequestInvalid");
        }
        String baseUrl;
        if (onLan) {
            try {
                baseUrl = lanAddresses.require(request.suiteBaseUrl());
            } catch (LocalizedException e) {
                throw new SuiteException(400, "SUITE_ADDRESS", e.getCode());
            }
        } else {
            baseUrl = SuiteAddress.check(request.suiteBaseUrl());
        }
        List<Map<String, Object>> codes = jdbc.queryForList("SELECT id, association_id FROM suite_pairing_codes"
                + " WHERE code_hash = ? AND used_at IS NULL AND expires_at > ?",
                SuiteCrypto.sha256(SuiteCrypto.normalizeCode(request.code())), Timestamp.valueOf(now));
        if (codes.isEmpty()) {
            fail(now);
            throw new SuiteException(400, "SUITE_PAIRING_CODE", "suite.pairingCodeWrong");
        }
        long codeId = ((Number) codes.get(0).get("id")).longValue();
        long associationId = ((Number) codes.get(0).get("association_id")).longValue();
        if (peers.active(associationId, request.app()).isPresent()) {
            throw new SuiteException(409, "SUITE_ALREADY_PAIRED", "suite.alreadyPaired");
        }
        jdbc.update("UPDATE suite_pairing_codes SET used_at = ? WHERE id = ?", Timestamp.valueOf(now), codeId);
        String inbound = SuiteCrypto.token();
        String label = request.label().trim();
        long peerId = peers.insert(associationId, request.app(), label, baseUrl, inbound, request.token(), now, fingerprint, own);
        audit.recordAs(null, label, associationId, "SUITE_PAIR", "SuitePeer", peerId, request.app());
        Map<String, Object> answer = new LinkedHashMap<>();
        answer.put("schema", 1);
        answer.put("app", APP);
        answer.put("label", associationName(associationId));
        answer.put("token", inbound);
        if (onLan) {
            answer.put("certFingerprint", own);
        }
        return answer;
    }

    /** A code shown by the other app was typed here, for an app on this computer. */
    public SuitePeer pairWith(long associationId, String code, String suiteBaseUrl) {
        return pairWith(associationId, code, suiteBaseUrl, null);
    }

    /**
     * A code shown by the other app was typed here: calls the other app and records the pairing. An {@code https}
     * address is on the local network: the person compared {@code confirmedFingerprint} with the one the other app
     * shows, the call trusts that certificate alone, and the other app must answer with the same fingerprint.
     */
    @Transactional
    public SuitePeer pairWith(long associationId, String code, String suiteBaseUrl, String confirmedFingerprint) {
        boolean onLan = SuiteLanAddresses.isLan(suiteBaseUrl);
        String baseUrl;
        String ownBaseUrl;
        String pinned = null;
        if (onLan) {
            baseUrl = lanAddresses.require(suiteBaseUrl);
            ownBaseUrl = lan.baseUrl();
            if (ownBaseUrl == null) {
                throw new LocalizedException("suite.lanOff");
            }
            pinned = SuiteCertificate.normalize(confirmedFingerprint);
            if (pinned == null) {
                throw new LocalizedException("suite.fingerprintRequired");
            }
        } else {
            baseUrl = SuiteAddress.check(suiteBaseUrl);
            ownBaseUrl = ownBaseUrl();
        }
        String typed = SuiteCrypto.normalizeCode(code);
        if (typed.length() != SuiteCrypto.CODE_LENGTH) {
            throw new LocalizedException("suite.pairingCodeWrong");
        }
        if (peers.active(associationId).isPresent()) {
            throw new LocalizedException("suite.alreadyPaired");
        }
        String inbound = SuiteCrypto.token();
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("schema", 1);
        body.put("code", typed);
        body.put("app", APP);
        body.put("label", associationName(associationId));
        body.put("suiteBaseUrl", ownBaseUrl);
        body.put("token", inbound);
        String own = onLan ? lan.fingerprint() : null;
        if (onLan) {
            body.put("certFingerprint", own);
        }
        SuitePeerClient.Reply reply;
        try {
            reply = client.send(baseUrl, pinned, "/pair", null, "POST", body);
        } catch (SuitePeerClient.CertificateChangedException e) {
            throw new LocalizedException("suite.fingerprintMismatch");
        } catch (SuitePeerClient.UnreachableException e) {
            throw new LocalizedException("suite.peerUnreachable");
        }
        if (!reply.ok()) {
            String refused = reply.body() == null ? "" : reply.body().path("code").asText("");
            throw new LocalizedException(switch (refused) {
                case "SUITE_ALREADY_PAIRED" -> "suite.peerAlreadyPaired";
                case "SUITE_PAIRING_LOCKED" -> "suite.pairingLocked";
                case "SUITE_ADDRESS" -> "suite.ownAddressRefused";
                default -> "suite.pairingCodeWrong";
            });
        }
        JsonNode answer = reply.body();
        String app = answer == null ? "" : answer.path("app").asText("");
        String token = answer == null ? "" : answer.path("token").asText("");
        String label = answer == null ? "" : answer.path("label").asText("").trim();
        if (!APP_NAME.matcher(app).matches() || APP.equals(app) || token.length() < MIN_TOKEN || token.length() > MAX_TOKEN) {
            throw new LocalizedException("suite.peerAnswerInvalid");
        }
        if (onLan && !pinned.equals(SuiteCertificate.normalize(answer.path("certFingerprint").asText("")))) {
            throw new LocalizedException("suite.fingerprintMismatch");
        }
        LocalDateTime now = now();
        String shown = label.isEmpty() ? app : label.substring(0, Math.min(200, label.length()));
        long peerId = peers.insert(associationId, app, shown, baseUrl, inbound, token, now, pinned, own);
        audit.record(associationId, "SUITE_PAIR", "SuitePeer", peerId, app);
        return peers.find(peerId).orElseThrow();
    }

    /** Ends a pairing from this side; the other app is told when it is reachable. References stay, read-only. */
    @Transactional
    public void unpair(long associationId, long peerId) {
        SuitePeer peer = peers.find(peerId).filter(found -> found.associationId() == associationId && found.active())
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        try {
            client.delete(peer, "/pair");
        } catch (SuitePeerClient.UnreachableException e) {
            // The other app is closed: its token stops working here anyway, and it learns at its next call.
        }
        peers.revoke(peerId, now());
        audit.record(associationId, "SUITE_UNPAIR", "SuitePeer", peerId, peer.app());
    }

    /** The other app ended the pairing. */
    @Transactional
    public void unpairedByPeer(SuitePeer peer) {
        peers.revoke(peer.id(), now());
        audit.recordAs(null, peer.label(), peer.associationId(), "SUITE_UNPAIR", "SuitePeer", peer.id(), peer.app());
    }

    /** This backend's suite address on the same PC. */
    public String ownBaseUrl() {
        String port = environment.getProperty("local.server.port");
        if (port == null || port.isBlank() || "0".equals(port)) {
            throw new LocalizedException("suite.notReady");
        }
        return "http://127.0.0.1:" + port + SuiteAddress.PATH;
    }

    private String associationName(long associationId) {
        return associations.findById(associationId).map(association -> association.getName())
                .orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    private synchronized boolean blocked(LocalDateTime now) {
        while (!failures.isEmpty() && failures.peekFirst().isBefore(now.minus(CODE_LIFETIME))) {
            failures.removeFirst();
        }
        return failures.size() >= MAX_FAILURES;
    }

    private synchronized void fail(LocalDateTime now) {
        failures.addLast(now);
        if (failures.size() >= MAX_FAILURES) {
            jdbc.update("UPDATE suite_pairing_codes SET used_at = ? WHERE used_at IS NULL", Timestamp.valueOf(now));
        }
    }

    private LocalDateTime now() {
        return LocalDateTime.now(clock.withZone(ZoneOffset.UTC)).withNano(0);
    }
}
