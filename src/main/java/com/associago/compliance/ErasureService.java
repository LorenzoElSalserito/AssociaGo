package com.associago.compliance;

import com.associago.shared.i18n.LocalizedException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * "Anonymize now" for an accepted erasure request (GDPR art. 17; owner decision of 2026-12-17): before the
 * {@value RetentionService#YEARS}-year limit, the person named in the request is anonymized at once and the
 * request is closed as answered. Only a person whose every membership, in any association, has ended can be
 * anonymized: anonymization is global (single registry), so an active membership elsewhere blocks it. The legal
 * members register keeps the name (no known term allows otherwise). The anonymizer's ANONYMIZE audit entry
 * names the request.
 */
@Service
public class ErasureService {

    private static final String REASON = "erasure request ";

    /** A person of the association who can be anonymized now. */
    public record Person(long id, String name) {
    }

    private final DataSubjectRequestRepository requests;
    private final PersonAnonymizer anonymizer;
    private final JdbcTemplate jdbc;
    private final Clock clock;

    @Autowired
    public ErasureService(DataSubjectRequestRepository requests, PersonAnonymizer anonymizer, JdbcTemplate jdbc) {
        this(requests, anonymizer, jdbc, Clock.systemDefaultZone());
    }

    ErasureService(DataSubjectRequestRepository requests, PersonAnonymizer anonymizer, JdbcTemplate jdbc, Clock clock) {
        this.requests = requests;
        this.anonymizer = anonymizer;
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** People of the association, not yet anonymized, whose memberships have all ended everywhere. */
    @Transactional(readOnly = true)
    public List<Person> people(Long associationId) {
        Map<Long, String> names = new HashMap<>();
        Set<Long> active = new HashSet<>();
        jdbc.query("SELECT u.id, u.last_name, u.first_name, m.status, m.exit_date FROM users u"
                        + " JOIN user_associations m ON m.user_id = u.id WHERE u.anonymized_at IS NULL AND u.id IN"
                        + " (SELECT x.user_id FROM user_associations x WHERE x.association_id = ?)",
                row -> {
                    long id = row.getLong(1);
                    String first = row.getString(3);
                    names.put(id, (row.getString(2) + " " + (first == null ? "" : first)).trim());
                    if (!RetentionService.ENDED.contains(row.getString(4)) && row.getObject(5) == null) {
                        active.add(id);
                    }
                }, associationId);
        List<Person> people = new ArrayList<>();
        names.forEach((id, name) -> {
            if (!active.contains(id)) {
                people.add(new Person(id, name));
            }
        });
        people.sort((a, b) -> a.name().compareToIgnoreCase(b.name()));
        return people;
    }

    /**
     * Anonymizes the person of an open erasure request and closes it as answered with the given outcome.
     * {@code userId} names the person when the request was registered without one.
     */
    @Transactional
    public DataSubjectRequest anonymizeNow(Long associationId, Long requestId, Long userId, String outcome) {
        DataSubjectRequest request = requests.findById(requestId)
                .filter(found -> found.getAssociationId().equals(associationId))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        if (!"ERASURE".equals(request.getRequestType())) {
            throw new LocalizedException("error.privacyRequest.notErasure");
        }
        if (!DataSubjectRequestService.OPEN.equals(request.getStatus())
                && !DataSubjectRequestService.EXTENDED.equals(request.getStatus())) {
            throw new LocalizedException("error.privacyRequest.notOpen");
        }
        String text = outcome == null ? "" : outcome.trim();
        if (text.isEmpty()) {
            throw new LocalizedException("error.privacyRequest.outcomeRequired");
        }
        Long person = request.getUserId() != null ? request.getUserId() : userId;
        if (person == null) {
            throw new LocalizedException("error.privacyRequest.personRequired");
        }
        if (people(associationId).stream().noneMatch(candidate -> candidate.id() == person)) {
            throw new LocalizedException("error.privacyRequest.personStillActive");
        }
        request.setUserId(person);
        requests.saveAndFlush(request);
        anonymizer.anonymize(person, associationId, REASON + requestId);

        // The anonymizer rewrites the request's name in SQL; the entity in memory still holds the old one.
        DataSubjectRequest closed = request;
        closed.setSubjectName(PersonAnonymizer.placeholder(person));
        closed.setStatus(DataSubjectRequestService.COMPLETED);
        closed.setOutcome(text);
        closed.setClosedOn(LocalDate.now(clock));
        closed.setUpdatedAt(LocalDateTime.now(clock.withZone(ZoneOffset.UTC)).withNano(0));
        return requests.save(closed);
    }
}
