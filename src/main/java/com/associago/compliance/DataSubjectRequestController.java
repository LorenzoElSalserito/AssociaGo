package com.associago.compliance;

import com.associago.shared.tenant.AssociationScope;
import java.time.LocalDate;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Requests about personal data of the active association (TRD-CMP-008). No deletion: closed, never removed. */
@RestController
@RequestMapping("/api/v1/privacy/requests")
public class DataSubjectRequestController {

    /** Extension reason. */
    public record Reason(String reason) {
    }

    /** How a request ended. */
    public record Closing(String status, String outcome, LocalDate closedOn) {
    }

    /** "Anonymize now": the person (when the request names none) and what the person is told. */
    public record Erasure(Long userId, String outcome) {
    }

    private final DataSubjectRequestService service;
    private final ErasureService erasure;
    private final AssociationScope scope;

    public DataSubjectRequestController(DataSubjectRequestService service, ErasureService erasure, AssociationScope scope) {
        this.service = service;
        this.erasure = erasure;
        this.scope = scope;
    }

    @GetMapping
    public List<DataSubjectRequest> list() {
        return service.list(scope.required());
    }

    @PostMapping
    public DataSubjectRequest create(@RequestBody DataSubjectRequestService.Draft draft) {
        return service.create(scope.required(), draft);
    }

    @PostMapping("/{id}/extend")
    public DataSubjectRequest extend(@PathVariable Long id, @RequestBody Reason body) {
        return service.extend(scope.required(), id, body.reason());
    }

    /** People who can be anonymized now: every membership, in any association, has ended. */
    @GetMapping("/erasable-people")
    public List<ErasureService.Person> erasablePeople() {
        return erasure.people(scope.required());
    }

    /** Anonymizes the person of an open erasure request and closes it as answered (owner decision 2026-12-17). */
    @PostMapping("/{id}/anonymize")
    public DataSubjectRequest anonymize(@PathVariable Long id, @RequestBody Erasure body) {
        return erasure.anonymizeNow(scope.required(), id, body == null ? null : body.userId(),
                body == null ? null : body.outcome());
    }

    @PostMapping("/{id}/close")
    public DataSubjectRequest close(@PathVariable Long id, @RequestBody Closing body) {
        return service.close(scope.required(), id, body.status(), body.outcome(), body.closedOn());
    }
}
