package com.associago.suite;

import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;
import com.fasterxml.jackson.databind.JsonNode;
import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * The suite API the paired app calls (contract §3.3–3.5). Every answer is a DTO built here: references
 * {id, code, label, state}, pages of them, dated items, event outcomes. No entity is ever serialized.
 */
@RestController
@RequestMapping("/api/suite/v1")
public class SuiteApiController {

    private static final long MAX_AGENDA_DAYS = 400;

    private final SuitePairingService pairing;
    private final SuiteRefs refs;
    private final SuiteEvents events;
    private final Messages messages;

    public SuiteApiController(SuitePairingService pairing, SuiteRefs refs, SuiteEvents events, Messages messages) {
        this.pairing = pairing;
        this.refs = refs;
        this.events = events;
        this.messages = messages;
    }

    @PostMapping("/pair")
    public Map<String, Object> pair(@RequestBody(required = false) SuitePairingService.PairRequest request,
                                    HttpServletRequest http) {
        return pairing.accept(request, SuiteLanPortFilter.fromLan(http));
    }

    @DeleteMapping("/pair")
    public ResponseEntity<Void> unpair(HttpServletRequest request) {
        pairing.unpairedByPeer(peer(request));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/refs/{type}/{id}")
    public ResponseEntity<Map<String, Object>> ref(@PathVariable String type, @PathVariable String id, HttpServletRequest request) {
        return refs.find(peer(request).associationId(), type, id).map(SuiteRefs::json).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/search")
    public Map<String, Object> search(@RequestParam(required = false) String q, @RequestParam(required = false) String types,
                                      HttpServletRequest request) {
        return Map.of("items", refs.search(peer(request).associationId(), q, split(types)).stream().map(SuiteRefs::json).toList());
    }

    @GetMapping("/export/refs")
    public Map<String, Object> export(@RequestParam(required = false) String types, @RequestParam(required = false) String cursor,
                                      @RequestParam(required = false) Integer limit,
                                      @RequestParam(name = "updated_since", required = false) String updatedSince,
                                      HttpServletRequest request) {
        return refs.export(peer(request).associationId(), split(types), cursor, limit, updatedSince);
    }

    @GetMapping("/agenda")
    public Map<String, Object> agenda(@RequestParam String from, @RequestParam String to, HttpServletRequest request) {
        LocalDate start;
        LocalDate end;
        try {
            start = LocalDate.parse(from);
            end = LocalDate.parse(to);
        } catch (DateTimeParseException e) {
            throw new SuiteException(400, "SUITE_BAD_REQUEST", "suite.requestInvalid");
        }
        if (end.isBefore(start) || ChronoUnit.DAYS.between(start, end) > MAX_AGENDA_DAYS) {
            throw new SuiteException(400, "SUITE_BAD_REQUEST", "suite.requestInvalid");
        }
        return Map.of("items", refs.agenda(peer(request).associationId(), start, end).stream().map(item -> {
            Map<String, Object> json = new LinkedHashMap<>();
            json.put("ref", SuiteRefs.json(item.ref()));
            json.put("date", item.date().toString());
            json.put("endDate", item.endDate() == null ? null : item.endDate().toString());
            json.put("kind", item.kind());
            return json;
        }).toList());
    }

    @PostMapping("/events")
    public Map<String, Object> event(@RequestBody(required = false) JsonNode event, HttpServletRequest request) {
        return events.receive(peer(request), event);
    }

    @ExceptionHandler(SuiteException.class)
    public ResponseEntity<Map<String, Object>> refused(SuiteException e) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", e.status());
        body.put("code", e.code());
        body.put("message", messages.get(e.messageKey()));
        return ResponseEntity.status(e.status()).body(body);
    }

    @ExceptionHandler(LocalizedException.class)
    public ResponseEntity<Map<String, Object>> invalid(LocalizedException e) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("status", 400);
        body.put("code", "SUITE_BAD_REQUEST");
        body.put("message", messages.describe(e));
        return ResponseEntity.badRequest().body(body);
    }

    private static SuitePeer peer(HttpServletRequest request) {
        Object peer = request.getAttribute(SuiteTokenFilter.PEER);
        if (!(peer instanceof SuitePeer found)) {
            throw new SuiteException(401, "SUITE_TOKEN", "suite.tokenRefused");
        }
        return found;
    }

    private static List<String> split(String types) {
        return types == null || types.isBlank() ? List.of()
                : Arrays.stream(types.split(",")).map(String::trim).filter(type -> !type.isEmpty()).toList();
    }
}
