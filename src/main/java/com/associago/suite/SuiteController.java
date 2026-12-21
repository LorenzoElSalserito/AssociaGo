package com.associago.suite;

import com.associago.compliance.AuditService;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.tenant.AssociationScope;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Settings › Suite for the active association: pairing, its state and the adoption wizard (administrators). The local
 * network (contract INT2) is one switch for the whole installation, also turned on by an administrator.
 */
@RestController
@RequestMapping("/api/v1/suite")
public class SuiteController {

    /**
     * A code shown by the other app and where that app answers: on this PC, or on the local network with the
     * fingerprint the person compared and confirmed.
     */
    public record PairWith(String code, String suiteBaseUrl, String certFingerprint) {
    }

    /** The local network switch: on at an address and port of this computer, the warning read; or off. */
    public record LanSwitch(Boolean enabled, String address, Integer port, Boolean acknowledged) {
    }

    /** An address of the other app on the local network, to read its certificate's fingerprint. */
    public record LanAddress(String suiteBaseUrl) {
    }

    /** The other app's types to propose in "Complete the data". */
    public record Proposal(List<String> types) {
    }

    private final SuitePairingService pairing;
    private final SuitePeers peers;
    private final SuiteAdoption adoption;
    private final JdbcTemplate jdbc;
    private final AssociationScope scope;
    private final SuiteLan lan;
    private final SuitePeerClient client;
    private final AuditService audit;

    public SuiteController(SuitePairingService pairing, SuitePeers peers, SuiteAdoption adoption, JdbcTemplate jdbc,
                           AssociationScope scope, SuiteLan lan, SuitePeerClient client, AuditService audit) {
        this.pairing = pairing;
        this.peers = peers;
        this.adoption = adoption;
        this.jdbc = jdbc;
        this.scope = scope;
        this.lan = lan;
        this.client = client;
        this.audit = audit;
    }

    @GetMapping("/status")
    public Map<String, Object> status() {
        long association = scope.required();
        Map<String, Object> status = new LinkedHashMap<>();
        SuitePeer active = peers.active(association).orElse(null);
        status.put("peer", active == null ? null : view(active));
        status.put("history", peers.ofAssociation(association).stream().filter(peer -> !peer.active()).map(this::view).toList());
        status.put("links", jdbc.queryForObject("SELECT COUNT(*) FROM suite_links WHERE association_id = ?", Long.class, association));
        status.put("pending", active == null ? 0L : jdbc.queryForObject(
                "SELECT COUNT(*) FROM suite_outbox WHERE peer_id = ? AND delivered_at IS NULL", Long.class, active.id()));
        status.put("types", active == null ? List.of() : adoption.types(association, active.app()));
        return status;
    }

    @PostMapping("/pairing-code")
    public SuitePairingService.PairingCode code() {
        long association = scope.required();
        if (peers.active(association).isPresent()) {
            throw new LocalizedException("suite.alreadyPaired");
        }
        return pairing.newCode(association);
    }

    @PostMapping("/pair-with")
    public Map<String, Object> pairWith(@RequestBody PairWith body) {
        return view(pairing.pairWith(scope.required(), body == null ? null : body.code(), body == null ? null : body.suiteBaseUrl(),
                body == null ? null : body.certFingerprint()));
    }

    @GetMapping("/lan")
    public Map<String, Object> lan() {
        scope.required();
        return lan.view();
    }

    @PutMapping("/lan")
    public Map<String, Object> switchLan(@RequestBody LanSwitch body) {
        long association = scope.required();
        boolean on = body != null && Boolean.TRUE.equals(body.enabled());
        Map<String, Object> view = lan.set(on, body == null ? null : body.address(), body == null ? null : body.port(),
                body != null && Boolean.TRUE.equals(body.acknowledged()));
        audit.record(association, on ? "SUITE_LAN_ON" : "SUITE_LAN_OFF", "SuiteLan", null,
                on ? view.get("baseUrl") + " " + view.get("fingerprint") : null);
        return view;
    }

    @PostMapping("/lan/regenerate")
    public Map<String, Object> regenerate() {
        long association = scope.required();
        int ended = lan.regenerate();
        Map<String, Object> view = new LinkedHashMap<>(lan.view());
        view.put("endedPairings", ended);
        audit.record(association, "SUITE_LAN_REGENERATE", "SuiteLan", null, view.get("fingerprint") + " (" + ended + ")");
        return view;
    }

    @PostMapping("/lan/fingerprint")
    public Map<String, Object> fingerprintAt(@RequestBody LanAddress body) {
        scope.required();
        try {
            return Map.of("certFingerprint", SuiteCertificate.grouped(client.fingerprintAt(body == null ? null : body.suiteBaseUrl())));
        } catch (SuitePeerClient.UnreachableException e) {
            throw new LocalizedException("suite.peerUnreachable");
        }
    }

    @DeleteMapping("/peers/{id}")
    public ResponseEntity<Void> unpair(@PathVariable long id) {
        pairing.unpair(scope.required(), id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/peer-types")
    public List<Map<String, Object>> fetchTypes() {
        return adoption.fetchTypes(scope.required());
    }

    @PostMapping("/proposals")
    public Map<String, Object> propose(@RequestBody Proposal body) {
        return adoption.propose(scope.required(), body == null ? null : body.types());
    }

    private Map<String, Object> view(SuitePeer peer) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", peer.id());
        view.put("app", peer.app());
        view.put("label", peer.label());
        view.put("pairedAt", peer.pairedAt() == null ? null : SuiteRefs.iso(peer.pairedAt()));
        view.put("lastContactAt", peer.lastContactAt() == null ? null : SuiteRefs.iso(peer.lastContactAt()));
        view.put("revokedAt", peer.revokedAt() == null ? null : SuiteRefs.iso(peer.revokedAt()));
        view.put("lan", peer.lan());
        view.put("certFingerprint", SuiteCertificate.grouped(peer.certFingerprint()));
        view.put("certChangedAt", peer.certChangedAt() == null ? null : SuiteRefs.iso(peer.certChangedAt()));
        return view;
    }
}
