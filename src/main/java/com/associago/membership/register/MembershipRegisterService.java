package com.associago.membership.register;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Reads the members register (ADR-015); the database writes it. */
@Service
@Transactional(readOnly = true)
public class MembershipRegisterService {

    private static final Set<String> EXIT_EVENTS = Set.of("EXIT", "REMOVED");

    private final MembershipRegisterRepository repository;

    public MembershipRegisterService(MembershipRegisterRepository repository) {
        this.repository = repository;
    }

    /** Every event of the association, oldest first. */
    public List<MembershipRegisterEntry> events(Long associationId) {
        return repository.findByAssociationIdOrderByIdAsc(associationId);
    }

    /**
     * One line per membership, by register number. With a year, only the members
     * who belonged to the association during that year (admitted before its end,
     * not gone before its start).
     */
    public List<RegisterLine> lines(Long associationId, Integer year) {
        Map<Long, List<MembershipRegisterEntry>> byMembership = new LinkedHashMap<>();
        for (MembershipRegisterEntry entry : events(associationId)) {
            Long key = entry.getUserAssociationId() == null ? -entry.getId() : entry.getUserAssociationId();
            byMembership.computeIfAbsent(key, k -> new ArrayList<>()).add(entry);
        }
        List<RegisterLine> lines = new ArrayList<>();
        for (List<MembershipRegisterEntry> history : byMembership.values()) {
            RegisterLine line = line(history);
            if (year == null || belongsTo(line, year)) {
                lines.add(line);
            }
        }
        lines.sort((a, b) -> Integer.compare(a.registerNumber() == null ? Integer.MAX_VALUE : a.registerNumber(),
                b.registerNumber() == null ? Integer.MAX_VALUE : b.registerNumber()));
        return lines;
    }

    private static RegisterLine line(List<MembershipRegisterEntry> history) {
        MembershipRegisterEntry first = history.get(0);
        MembershipRegisterEntry last = history.get(history.size() - 1);
        LocalDate admission = null;
        LocalDate exit = null;
        String reason = null;
        String status = null;
        boolean migration = false;
        for (MembershipRegisterEntry entry : history) {
            switch (entry.getEvent()) {
                case "ADMISSION" -> {
                    admission = entry.getEffectiveDate();
                    migration = "MIGRATION".equals(entry.getNote());
                }
                case "REINSTATEMENT" -> {
                    exit = null;
                    reason = null;
                }
                default -> {
                    if (EXIT_EVENTS.contains(entry.getEvent()) && exit == null) {
                        exit = entry.getEffectiveDate();
                        reason = entry.getExitReason();
                    }
                }
            }
            if (entry.getToStatus() != null) {
                status = entry.getToStatus();
            }
        }
        if ("REMOVED".equals(last.getEvent()) || "EXIT".equals(last.getEvent()) && last.getToStatus() == null) {
            status = "REMOVED";
        }
        return new RegisterLine(first.getRegisterNumber(), first.getUserAssociationId(), last.getUserId(),
                last.getLastName(), last.getFirstName(), last.getTaxCode(), last.getBirthDate(), last.getCardNumber(),
                admission, exit, reason, status, migration);
    }

    private static boolean belongsTo(RegisterLine line, int year) {
        boolean admittedBeforeEnd = line.admissionDate() == null || line.admissionDate().getYear() <= year;
        boolean notGoneBeforeStart = line.exitDate() == null || line.exitDate().getYear() >= year;
        return admittedBeforeEnd && notGoneBeforeStart;
    }
}
