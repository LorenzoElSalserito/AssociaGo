package com.associago.compliance;

import com.associago.shared.i18n.LocalizedException;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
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
 * Retention of personal data (TRD-CMP-006, DAT-033; owner decision of 2026-12-13): a person is kept for
 * {@value #YEARS} years after the end of their last relationship with any association, then anonymized, never
 * deleted. The end is the latest of: the end of each membership (exit, expiry, last renewal or joining date) and
 * each registration to an activity or event. A person with a membership that has not ended (active, suspended)
 * is never a candidate. Nothing happens on its own: the app lists who is due and someone confirms. Guests of
 * events that ended {@value #YEARS} years ago lose their name and email the same way.
 */
@Service
public class RetentionService {

    /** Years personal data are kept after the relationship ends (owner decision of 2026-12-13). */
    public static final int YEARS = 15;
    /** Membership states that end the relationship; any other state keeps the person. */
    static final Set<String> ENDED = Set.of("EXPIRED", "RESIGNED", "EXCLUDED", "DECEASED");
    private static final String REASON = "retention " + YEARS + "y";

    /** A person due for anonymization, with the day the last relationship ended. */
    public record Candidate(long id, String name, LocalDate lastRelationship) {
    }

    /** What the retention rule finds today for one association. */
    public record Overview(int years, LocalDate cutoff, List<Candidate> people, int guests) {
    }

    /** What a confirmed run did. */
    public record Result(int people, int guests) {
    }

    @PersistenceContext
    private EntityManager entities;

    private final PersonAnonymizer anonymizer;
    private final JdbcTemplate jdbc;
    private final AuditService audit;
    private final Clock clock;

    @Autowired
    public RetentionService(PersonAnonymizer anonymizer, JdbcTemplate jdbc, AuditService audit) {
        this(anonymizer, jdbc, audit, Clock.systemDefaultZone());
    }

    RetentionService(PersonAnonymizer anonymizer, JdbcTemplate jdbc, AuditService audit, Clock clock) {
        this.anonymizer = anonymizer;
        this.jdbc = jdbc;
        this.audit = audit;
        this.clock = clock;
    }

    /** The last day whose relationships are old enough: everything that ended on or before it is due. */
    public LocalDate cutoff() {
        return LocalDate.now(clock).minusYears(YEARS);
    }

    @Transactional(readOnly = true)
    public Overview overview(Long associationId) {
        return new Overview(YEARS, cutoff(), candidates(associationId), guests(associationId).size());
    }

    /**
     * Anonymizes the confirmed people (each checked again against the rule) and the expired guests of the
     * association's events, in one transaction; a person no longer due is skipped.
     */
    @Transactional
    public Result run(Long associationId, Collection<Long> confirmed) {
        if (confirmed == null) {
            throw new LocalizedException("error.retention.nothingSelected");
        }
        Set<Long> due = new HashSet<>();
        candidates(associationId).forEach(candidate -> due.add(candidate.id()));
        int people = 0;
        for (Long id : new HashSet<>(confirmed)) {
            if (id != null && due.contains(id) && anonymizer.anonymize(id, associationId, REASON)) {
                people++;
            }
        }
        List<Long> guests = guests(associationId);
        for (Long guest : guests) {
            jdbc.update("UPDATE event_participants SET guest_name = ?, guest_email = NULL, notes = NULL WHERE id = ?",
                    PersonAnonymizer.PLACEHOLDER + "G" + guest, guest);
        }
        if (people > 0 || !guests.isEmpty()) {
            audit.record(associationId, "RETENTION_RUN", "User", null,
                    REASON + ": " + people + " people, " + guests.size() + " guests");
        }
        return new Result(people, guests.size());
    }

    /**
     * People of this association whose last relationship anywhere ended on or before the cutoff. Rows of other
     * associations are read as plain values (never as entities), so the tenant guard is not involved and nothing
     * of theirs leaves this method but the verdict.
     */
    private List<Candidate> candidates(Long associationId) {
        List<Object[]> memberships = entities.createQuery(
                "select u.id, u.lastName, u.firstName, m.status, m.exitDate, m.expirationDate, m.lastRenewalDate, m.joinDate"
                        + " from UserAssociation m join m.user u where u.anonymizedAt is null and u.id in"
                        + " (select x.user.id from UserAssociation x where x.association.id = :association)",
                Object[].class).setParameter("association", associationId).getResultList();
        Map<Long, LocalDate> last = new HashMap<>();
        Set<Long> kept = new HashSet<>();
        Map<Long, String> names = new HashMap<>();
        for (Object[] row : memberships) {
            long id = ((Number) row[0]).longValue();
            names.put(id, (row[1] + " " + (row[2] == null ? "" : row[2])).trim());
            LocalDate exit = (LocalDate) row[4];
            if (!ENDED.contains((String) row[3]) && exit == null) {
                kept.add(id);
                continue;
            }
            LocalDate end = firstOf(exit, (LocalDate) row[5], (LocalDate) row[6], (LocalDate) row[7]);
            if (end == null) {
                kept.add(id);
            } else {
                last.merge(id, end, RetentionService::later);
            }
        }
        last.keySet().removeAll(kept);
        if (last.isEmpty()) {
            return List.of();
        }
        for (Object[] row : entities.createQuery(
                "select p.user.id, p.registrationDate from ActivityParticipant p where p.user.id in :ids", Object[].class)
                .setParameter("ids", last.keySet()).getResultList()) {
            if (row[1] != null) {
                last.merge(((Number) row[0]).longValue(), (LocalDate) row[1], RetentionService::later);
            }
        }
        for (Object[] row : entities.createQuery(
                "select p.user.id, p.registrationDate from EventParticipant p where p.user.id in :ids", Object[].class)
                .setParameter("ids", last.keySet()).getResultList()) {
            if (row[1] != null) {
                last.merge(((Number) row[0]).longValue(), ((LocalDateTime) row[1]).toLocalDate(), RetentionService::later);
            }
        }
        LocalDate cutoff = cutoff();
        List<Candidate> due = new ArrayList<>();
        last.forEach((id, end) -> {
            if (!end.isAfter(cutoff)) {
                due.add(new Candidate(id, names.get(id), end));
            }
        });
        due.sort(Comparator.comparing(Candidate::lastRelationship).thenComparing(Candidate::name));
        return due;
    }

    /** Guests (registrations without a person) of this association's events that ended on or before the cutoff. */
    private List<Long> guests(Long associationId) {
        LocalDateTime limit = cutoff().plusDays(1).atStartOfDay();
        return entities.createQuery(
                "select p.id from EventParticipant p join p.event e where p.user is null and e.associationId = :association"
                        + " and coalesce(e.endDatetime, e.startDatetime) < :limit"
                        + " and (p.guestEmail is not null or (p.guestName is not null and p.guestName not like :done))",
                Long.class)
                .setParameter("association", associationId).setParameter("limit", limit)
                .setParameter("done", PersonAnonymizer.PLACEHOLDER + "%").getResultList();
    }

    private static LocalDate firstOf(LocalDate... dates) {
        for (LocalDate date : dates) {
            if (date != null) {
                return date;
            }
        }
        return null;
    }

    private static LocalDate later(LocalDate a, LocalDate b) {
        return a.isAfter(b) ? a : b;
    }
}
