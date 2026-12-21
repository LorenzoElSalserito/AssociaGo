package com.associago.compliance;

import com.associago.association.repository.AssociationRepository;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.shared.i18n.LocalizedException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Register of requests about personal data (TRD-CMP-008, GDPR art. 12(3)): a reply is due within one month
 * of receipt, extendable by two further months with a reason; each request ends answered or refused, with
 * what was done. Requests are never deleted from the app: the register is the association's evidence.
 */
@Service
public class DataSubjectRequestService {

    public static final String OPEN = "OPEN";
    public static final String EXTENDED = "EXTENDED";
    public static final String COMPLETED = "COMPLETED";
    public static final String REJECTED = "REJECTED";
    /** Access, rectification, erasure, restriction, portability, objection (GDPR arts. 15-18, 20, 21). */
    public static final Set<String> TYPES = Set.of("ACCESS", "RECTIFICATION", "ERASURE", "RESTRICTION", "PORTABILITY", "OBJECTION");
    private static final int MAX_NAME = 200;

    /** What is known when a request arrives. */
    public record Draft(String subjectName, Long userId, String requestType, String details, LocalDate receivedOn) {
    }

    private final DataSubjectRequestRepository repository;
    private final AssociationRepository associations;
    private final UserAssociationRepository memberships;
    private final Clock clock;

    @Autowired
    public DataSubjectRequestService(DataSubjectRequestRepository repository, AssociationRepository associations,
                                     UserAssociationRepository memberships) {
        this(repository, associations, memberships, Clock.systemDefaultZone());
    }

    DataSubjectRequestService(DataSubjectRequestRepository repository, AssociationRepository associations,
                              UserAssociationRepository memberships, Clock clock) {
        this.repository = repository;
        this.associations = associations;
        this.memberships = memberships;
        this.clock = clock;
    }

    public List<DataSubjectRequest> list(Long associationId) {
        return repository.findByAssociationIdOrderByReceivedOnDescIdDesc(associationId);
    }

    @Transactional
    public DataSubjectRequest create(Long associationId, Draft draft) {
        if (!associations.existsById(associationId)) {
            throw new LocalizedException("error.notFound");
        }
        String name = draft.subjectName() == null ? "" : draft.subjectName().trim();
        if (name.isEmpty() || name.length() > MAX_NAME) {
            throw new LocalizedException("error.privacyRequest.nameRequired");
        }
        if (draft.requestType() == null || !TYPES.contains(draft.requestType())) {
            throw new LocalizedException("error.privacyRequest.invalidType");
        }
        if (draft.receivedOn() == null || draft.receivedOn().isAfter(LocalDate.now(clock))) {
            throw new LocalizedException("error.privacyRequest.invalidDate");
        }
        if (draft.userId() != null && memberships.findByUserIdAndAssociationId(draft.userId(), associationId).isEmpty()) {
            throw new LocalizedException("error.notFound");
        }
        DataSubjectRequest request = new DataSubjectRequest();
        request.setAssociationId(associationId);
        request.setUserId(draft.userId());
        request.setSubjectName(name);
        request.setRequestType(draft.requestType());
        request.setDetails(blankToNull(draft.details()));
        request.setReceivedOn(draft.receivedOn());
        request.setDueOn(draft.receivedOn().plusMonths(1));
        request.setStatus(OPEN);
        request.setCreatedAt(utcNow());
        return repository.save(request);
    }

    /** Two more months, once, with the reason the person must be told (art. 12(3)). */
    @Transactional
    public DataSubjectRequest extend(Long associationId, Long id, String reason) {
        DataSubjectRequest request = owned(associationId, id);
        if (!OPEN.equals(request.getStatus())) {
            throw new LocalizedException("error.privacyRequest.notOpen");
        }
        request.setExtensionReason(required(reason, "error.privacyRequest.reasonRequired"));
        request.setDueOn(request.getReceivedOn().plusMonths(3));
        request.setStatus(EXTENDED);
        request.setUpdatedAt(utcNow());
        return repository.save(request);
    }

    /** Ends the request as answered or refused, with what was done (or why it was refused). */
    @Transactional
    public DataSubjectRequest close(Long associationId, Long id, String status, String outcome, LocalDate closedOn) {
        DataSubjectRequest request = owned(associationId, id);
        if (!OPEN.equals(request.getStatus()) && !EXTENDED.equals(request.getStatus())) {
            throw new LocalizedException("error.privacyRequest.notOpen");
        }
        if (!COMPLETED.equals(status) && !REJECTED.equals(status)) {
            throw new LocalizedException("error.privacyRequest.invalidStatus");
        }
        LocalDate day = closedOn == null ? LocalDate.now(clock) : closedOn;
        if (day.isBefore(request.getReceivedOn()) || day.isAfter(LocalDate.now(clock))) {
            throw new LocalizedException("error.privacyRequest.invalidDate");
        }
        request.setOutcome(required(outcome, "error.privacyRequest.outcomeRequired"));
        request.setStatus(status);
        request.setClosedOn(day);
        request.setUpdatedAt(utcNow());
        return repository.save(request);
    }

    private DataSubjectRequest owned(Long associationId, Long id) {
        return repository.findById(id).filter(request -> request.getAssociationId().equals(associationId))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    private static String required(String text, String code) {
        String value = blankToNull(text);
        if (value == null) {
            throw new LocalizedException(code);
        }
        return value;
    }

    private static String blankToNull(String text) {
        return text == null || text.isBlank() ? null : text.trim();
    }

    private LocalDateTime utcNow() {
        return LocalDateTime.now(clock.withZone(ZoneOffset.UTC)).withNano(0);
    }
}
