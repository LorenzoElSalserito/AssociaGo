package com.associago.review;

import com.associago.association.repository.AssociationRepository;
import com.associago.membership.MembershipService;
import com.associago.membership.UserAssociation;
import com.associago.membership.register.LenientDates;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.shared.i18n.LocalizedException;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Guided completion of the data a migration could not place on its own
 * (ADR-015 §2). Each case is a step: the user sees what the old archive held
 * and enters it the right way. Merging two persons is only a fallback, listed
 * apart, for records that really are the same person twice.
 */
@Service
public class DataReviewService {

    /** The guided fixes of each kind of case. */
    static final Map<String, List<String>> ACTIONS = Map.ofEntries(
            Map.entry("PERSON_WITHOUT_MEMBERSHIP", List.of("COMPLETE", "KEEP")),
            Map.entry("POSSIBLE_DUPLICATE_PERSON", List.of("DISTINCT")),
            Map.entry("VOLUNTEER_WITHOUT_ASSOCIATION", List.of("ASSIGN")),
            Map.entry("MEDICAL_CERTIFICATE_PERSON", List.of("CONFIRM", "REASSIGN")),
            Map.entry("ASSEMBLY_PARTICIPANT_LEGACY_ID", List.of("CONFIRM", "REASSIGN")),
            // V47 (B-16, B-22): links to rows that no longer exist, rows kept apart, rows without an association.
            Map.entry("DUPLICATE_CARD_NUMBER", List.of("CARD", "CONFIRM")),
            Map.entry("DANGLING_REFERENCE", List.of("CONFIRM")),
            Map.entry("PARKED_ROW", List.of("CONFIRM")),
            Map.entry("ROW_WITHOUT_ASSOCIATION", List.of("ASSIGN")),
            // Suite (owner decision 2026-12-17): a record of the other app to link to a person, or to keep as a
            // reference; an event the other app did not accept after every retry.
            Map.entry("SUITE_LINK_PROPOSAL", List.of("LINK", "REFERENCE")),
            Map.entry("SUITE_EVENT_FAILED", List.of("RETRY", "CONFIRM")));
    /** Rows an "assign" step may move to the open association: entity type to table. */
    private static final Map<String, String> ASSIGNABLE = Map.of(
            "Volunteer", "volunteers", "assemblies", "assemblies", "inventory_items", "inventory_items");
    /** Last resort, shown apart: the two records are one person. */
    static final Map<String, List<String>> FALLBACK_ACTIONS = Map.of(
            "PERSON_WITHOUT_MEMBERSHIP", List.of("MERGE"),
            "POSSIBLE_DUPLICATE_PERSON", List.of("MERGE"));
    /** Suite contract 0.6.1: a kind this version does not know can only be confirmed as it is. */
    static final List<String> UNKNOWN_KIND_ACTIONS = List.of("CONFIRM");
    private static final Set<String> STATUSES = Set.of("OPEN", "RESOLVED");
    private static final List<String> PERSON_FIELDS = List.of("first_name", "last_name", "tax_code", "email", "phone",
            "birth_date", "birth_place", "gender", "address", "city", "zip_code");

    /** What the user entered in a step. */
    public record Resolution(String action, Map<String, String> person, Map<String, String> membership,
                             Long targetUserId, Long targetMembershipId) {
    }

    private final DataReviewRepository repository;
    private final PersonMergeService merges;
    private final UserRepository users;
    private final UserAssociationRepository memberships;
    private final AssociationRepository associations;
    private final MembershipService membershipService;
    private final JdbcTemplate jdbc;

    public DataReviewService(DataReviewRepository repository, PersonMergeService merges, UserRepository users,
                             UserAssociationRepository memberships, AssociationRepository associations,
                             MembershipService membershipService, JdbcTemplate jdbc) {
        this.repository = repository;
        this.merges = merges;
        this.users = users;
        this.memberships = memberships;
        this.associations = associations;
        this.membershipService = membershipService;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(Long associationId, String status) {
        String wanted = status == null || !STATUSES.contains(status) ? "OPEN" : status;
        List<Map<String, Object>> result = new ArrayList<>();
        for (DataReviewItem item : repository.findVisible(associationId, wanted)) {
            result.add(view(item));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public long countOpen(Long associationId) {
        return repository.countOpen(associationId);
    }

    private Map<String, Object> view(DataReviewItem item) {
        Map<String, Object> view = new LinkedHashMap<>();
        view.put("id", item.getId());
        view.put("kind", item.getKind());
        view.put("status", item.getStatus());
        view.put("source", item.getSource());
        view.put("details", item.getDetails());
        view.put("entityType", item.getEntityType());
        view.put("entityId", item.getEntityId());
        view.put("relatedId", item.getRelatedId());
        view.put("actions", ACTIONS.getOrDefault(item.getKind(), UNKNOWN_KIND_ACTIONS));
        view.put("fallbackActions", FALLBACK_ACTIONS.getOrDefault(item.getKind(), List.of()));
        view.put("resolution", item.getResolution());
        view.put("createdAt", item.getCreatedAt());
        view.put("resolvedAt", item.getResolvedAt());
        switch (item.getKind()) {
            case "PERSON_WITHOUT_MEMBERSHIP" -> {
                view.put("person", person(item.getEntityId()));
                Map<String, Object> legacy = legacyMember(item.getRelatedId());
                view.put("legacy", legacy);
                view.put("suggestedMembership", suggestedMembership(legacy));
            }
            case "POSSIBLE_DUPLICATE_PERSON" -> {
                view.put("person", person(item.getEntityId()));
                view.put("other", person(item.getRelatedId()));
            }
            case "VOLUNTEER_WITHOUT_ASSOCIATION" -> view.put("person", person(item.getRelatedId()));
            case "MEDICAL_CERTIFICATE_PERSON" -> {
                view.put("certificate", first("SELECT id, issue_date, expiry_date, status, member_id, user_id"
                        + " FROM medical_certificates WHERE id = ?", item.getEntityId()));
                view.put("person", person(item.getRelatedId()));
                Map<String, Object> mapped = first("SELECT map.user_id FROM medical_certificates mc"
                        + " JOIN member_user_map map ON map.member_id = mc.member_id WHERE mc.id = ?", item.getEntityId());
                view.put("suggested", mapped == null ? null : person(((Number) mapped.get("user_id")).longValue()));
            }
            case "ASSEMBLY_PARTICIPANT_LEGACY_ID" -> {
                view.put("assembly", first("SELECT a.id, a.title, a.date FROM assembly_participants p"
                        + " JOIN assemblies a ON a.id = p.assembly_id WHERE p.id = ?", item.getEntityId()));
                view.put("current", membershipPerson(item.getRelatedId()));
                view.put("suggested", legacyParticipantMembership(item.getEntityId()));
            }
            case "DUPLICATE_CARD_NUMBER" -> {
                view.put("current", membershipPerson(item.getEntityId()));
                view.put("cardNumber", item.getDetails());
                Long association = item.getAssociationId();
                List<Map<String, Object>> holders = association == null ? List.of() : jdbc.queryForList(
                        "SELECT ua.id AS membership_id, u.id AS user_id, u.first_name, u.last_name, u.tax_code"
                        + " FROM user_associations ua JOIN users u ON u.id = ua.user_id"
                        + " WHERE ua.association_id = ? AND upper(trim(ua.membership_card_number)) = upper(trim(?))",
                        association, item.getDetails());
                view.put("holder", holders.isEmpty() ? null : lowerKeys(holders.get(0)));
            }
            case "PARKED_ROW" -> {
                Map<String, Object> parked = first("SELECT id, table_name, row_id, reason, data, parked_at FROM parked_rows WHERE id = ?",
                        item.getRelatedId());
                if (parked != null) {
                    parked.put("data", parse((String) parked.get("data")));
                }
                view.put("parked", parked);
            }
            case "ROW_WITHOUT_ASSOCIATION" -> view.put("label", item.getDetails());
            case "SUITE_LINK_PROPOSAL" -> {
                view.put("link", first("SELECT id, peer_app, peer_type, peer_ref, code, label, state, local_id FROM suite_links"
                        + " WHERE id = ?", item.getEntityId()));
                view.put("suggested", item.getRelatedId() == null ? null : person(item.getRelatedId()));
            }
            case "SUITE_EVENT_FAILED" -> view.put("event", first("SELECT o.id, o.type, o.attempts, o.last_error,"
                    + " p.label AS peer_label FROM suite_outbox o JOIN suite_peers p ON p.id = o.peer_id WHERE o.id = ?",
                    item.getEntityId()));
            default -> {
                // DANGLING_REFERENCE and unknown kinds are shown with their details only.
            }
        }
        return view;
    }

    /** Applies one step. Every write goes through the same rules as the rest of the app. */
    @Transactional
    public Map<String, Object> resolve(long id, Resolution input, Long associationId) {
        DataReviewItem item = repository.findById(id).orElseThrow(() -> new LocalizedException("error.notFound"));
        if (!"OPEN".equals(item.getStatus())) {
            throw new LocalizedException("review.alreadyResolved");
        }
        if (item.getAssociationId() != null && !item.getAssociationId().equals(associationId)) {
            throw new LocalizedException("error.notFound");
        }
        String action = input == null ? null : input.action();
        boolean allowed = ACTIONS.getOrDefault(item.getKind(), UNKNOWN_KIND_ACTIONS).contains(action)
                || FALLBACK_ACTIONS.getOrDefault(item.getKind(), List.of()).contains(action);
        if (!allowed) {
            throw new LocalizedException("review.unknownAction");
        }
        String resolution = switch (action) {
            case "COMPLETE" -> complete(item, input, associationId);
            case "KEEP" -> keep(item, input);
            case "DISTINCT" -> distinct(item, input);
            case "ASSIGN" -> assign(item, associationId);
            case "CONFIRM" -> "CONFIRMED";
            case "CARD" -> card(item, input, associationId);
            case "REASSIGN" -> reassign(item, input, associationId);
            case "MERGE" -> merge(item, input, associationId);
            case "LINK" -> link(item, input, associationId);
            case "REFERENCE" -> "REFERENCE";
            case "RETRY" -> retry(item);
            default -> throw new LocalizedException("review.unknownAction");
        };
        // A merge closes every item about the merged person, this one included.
        DataReviewItem current = repository.findById(id).orElse(item);
        if ("OPEN".equals(current.getStatus())) {
            current.setStatus("RESOLVED");
            current.setResolution(resolution);
            current.setResolvedAt(LocalDateTime.now(ZoneOffset.UTC));
            repository.save(current);
        }
        return Map.of("id", id, "resolution", resolution);
    }

    // The old member becomes a member of this association, with the data the user checked.
    private String complete(DataReviewItem item, Resolution input, Long associationId) {
        User person = updatePerson(item.getEntityId(), input.person());
        if (memberships.findByUserIdAndAssociationId(person.getId(), associationId).isPresent()) {
            throw new LocalizedException("review.alreadyMember");
        }
        Map<String, String> data = input.membership() == null ? Map.of() : input.membership();
        String status = Objects.requireNonNullElse(blank(data.get("status")), "ACTIVE");
        UserAssociation membership = new UserAssociation();
        membership.setUser(person);
        membership.setAssociation(associations.findById(associationId)
                .orElseThrow(() -> new LocalizedException("transfer.associationMissing")));
        membership.setRole(Objects.requireNonNullElse(blank(data.get("role")), "MEMBER"));
        membership.setStatus(MembershipService.EXIT_STATUSES.contains(status) ? "ACTIVE" : status);
        membership.setJoinDate(date(data, "joinDate"));
        membership.setExpirationDate(date(data, "expirationDate"));
        membership.setMembershipCardNumber(blank(data.get("cardNumber")));
        membership.setNotes(blank(data.get("notes")));
        membershipService.checkCardNumber(membership);
        membership = memberships.saveAndFlush(membership);
        if (MembershipService.EXIT_STATUSES.contains(status)) {
            // Admitted, then left: the register records both events with their dates.
            membershipService.cease(membership.getId(), status, date(data, "exitDate"), data.get("exitReason"));
        }
        return "COMPLETED:" + membership.getId();
    }

    // Not a member of this association (a contact, a supplier...): the person stays, corrected.
    private String keep(DataReviewItem item, Resolution input) {
        updatePerson(item.getEntityId(), input.person());
        return "KEPT";
    }

    // Two different persons. The user may correct the data that made them look alike.
    private String distinct(DataReviewItem item, Resolution input) {
        if (input.person() != null && !input.person().isEmpty()) {
            Long target = input.targetUserId() == null ? item.getEntityId() : input.targetUserId();
            if (!target.equals(item.getEntityId()) && !target.equals(item.getRelatedId())) {
                throw new LocalizedException("review.mergeTargetRequired");
            }
            updatePerson(target, input.person());
        }
        return "DISTINCT";
    }

    private String assign(DataReviewItem item, Long associationId) {
        String table = ASSIGNABLE.get(item.getEntityType());
        if (table == null) {
            throw new LocalizedException("review.unknownAction");
        }
        // The table name comes from the fixed list above, never from the request.
        jdbc.update("UPDATE " + table + " SET association_id = ? WHERE id = ? AND association_id IS NULL",
                associationId, item.getEntityId());
        return "ASSIGNED:" + associationId;
    }

    // B-22: the membership that lost a duplicate card number gets a new one, checked like any other.
    private String card(DataReviewItem item, Resolution input, Long associationId) {
        UserAssociation membership = memberships.findById(item.getEntityId())
                .filter(m -> m.getAssociation().getId().equals(associationId))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        String number = input.membership() == null ? null : blank(input.membership().get("cardNumber"));
        if (number == null) {
            throw new LocalizedException("review.cardNumberRequired");
        }
        membership.setMembershipCardNumber(number);
        membershipService.checkCardNumber(membership);
        memberships.saveAndFlush(membership);
        return "CARD_ASSIGNED:" + membership.getMembershipCardNumber();
    }

    private Object parse(String json) {
        try {
            return json == null ? null : new com.fasterxml.jackson.databind.ObjectMapper().readValue(json, Map.class);
        } catch (com.fasterxml.jackson.core.JsonProcessingException e) {
            return json;
        }
    }

    // Points the row to the person (certificate) or membership (assembly) the user picked.
    private String reassign(DataReviewItem item, Resolution input, Long associationId) {
        if ("MedicalCertificate".equals(item.getEntityType())) {
            Long person = input.targetUserId();
            if (person == null || users.findById(person).isEmpty()) {
                throw new LocalizedException("review.personRequired");
            }
            jdbc.update("UPDATE medical_certificates SET user_id = ? WHERE id = ?", person, item.getEntityId());
            return "REASSIGNED:" + person;
        }
        Long membership = input.targetMembershipId();
        UserAssociation chosen = membership == null ? null : memberships.findById(membership).orElse(null);
        if (chosen == null || !chosen.getAssociation().getId().equals(associationId)) {
            throw new LocalizedException("review.reassignNoMembership");
        }
        jdbc.update("UPDATE assembly_participants SET user_association_id = ? WHERE id = ?", membership, item.getEntityId());
        return "REASSIGNED:" + membership;
    }

    // A record of the other app is the same as a person of this association: the link is kept in the suite cache.
    private String link(DataReviewItem item, Resolution input, Long associationId) {
        Long person = input.targetUserId() != null ? input.targetUserId() : item.getRelatedId();
        if (person == null || (memberships.findByUserIdAndAssociationId(person, associationId).isEmpty()
                && jdbc.queryForObject("SELECT COUNT(*) FROM volunteers WHERE user_id = ? AND association_id = ?",
                        Integer.class, person, associationId) == 0)) {
            throw new LocalizedException("suite.personRequired");
        }
        int updated = jdbc.update("UPDATE suite_links SET local_type = 'person', local_id = ? WHERE id = ? AND association_id = ?",
                person, item.getEntityId(), associationId);
        if (updated == 0) {
            throw new LocalizedException("error.notFound");
        }
        return "LINKED:" + person;
    }

    // The other app was not reachable for a long time: the event is tried again at the next delivery round.
    private String retry(DataReviewItem item) {
        jdbc.update("UPDATE suite_outbox SET attempts = 0, next_attempt_at = ? WHERE id = ? AND delivered_at IS NULL",
                Timestamp.valueOf(LocalDateTime.now(ZoneOffset.UTC).withNano(0)), item.getEntityId());
        return "RETRIED";
    }

    // Fallback: the user states the two records are one person and picks the one to keep.
    private String merge(DataReviewItem item, Resolution input, Long associationId) {
        Long keep = input.targetUserId();
        if (keep == null) {
            throw new LocalizedException("review.mergeTargetRequired");
        }
        Long other;
        if ("PERSON_WITHOUT_MEMBERSHIP".equals(item.getKind())) {
            // The person created by the migration joins an existing person the user chose.
            other = item.getEntityId();
        } else if (keep.equals(item.getEntityId()) || keep.equals(item.getRelatedId())) {
            other = keep.equals(item.getEntityId()) ? item.getRelatedId() : item.getEntityId();
        } else {
            throw new LocalizedException("review.mergeTargetRequired");
        }
        merges.merge(keep, other, associationId);
        return "MERGED:" + keep;
    }

    private User updatePerson(Long id, Map<String, String> data) {
        User person = users.findById(id).orElseThrow(() -> new LocalizedException("error.notFound"));
        if (data == null || data.isEmpty()) {
            return person;
        }
        if (data.containsKey("first_name")) {
            person.setFirstName(required(data.get("first_name")));
        }
        if (data.containsKey("last_name")) {
            person.setLastName(required(data.get("last_name")));
        }
        if (data.containsKey("tax_code")) {
            String tax = blank(data.get("tax_code"));
            tax = tax == null ? null : tax.toUpperCase(Locale.ROOT);
            if (tax != null) {
                users.findByTaxCode(tax).filter(u -> !u.getId().equals(id)).ifPresent(u -> {
                    throw new LocalizedException("review.taxCodeInUse", u.getLastName() + " " + u.getFirstName());
                });
            }
            person.setTaxCode(tax);
        }
        if (data.containsKey("email")) {
            person.setEmail(blank(data.get("email")));
        }
        if (data.containsKey("phone")) {
            person.setPhone(blank(data.get("phone")));
        }
        if (data.containsKey("birth_date")) {
            person.setBirthDate(date(data, "birth_date"));
        }
        if (data.containsKey("birth_place")) {
            person.setBirthPlace(blank(data.get("birth_place")));
        }
        if (data.containsKey("gender")) {
            person.setGender(blank(data.get("gender")));
        }
        if (data.containsKey("address")) {
            person.setAddress(blank(data.get("address")));
        }
        if (data.containsKey("city")) {
            person.setCity(blank(data.get("city")));
        }
        if (data.containsKey("zip_code")) {
            person.setZipCode(blank(data.get("zip_code")));
        }
        person.setUpdatedAt(LocalDateTime.now());
        return users.saveAndFlush(person);
    }

    private Map<String, Object> person(Long id) {
        if (id == null) {
            return null;
        }
        Map<String, Object> row = first("SELECT id, " + String.join(", ", PERSON_FIELDS) + " FROM users WHERE id = ?", id);
        if (row == null) {
            return null;
        }
        row.put("memberships", jdbc.queryForList("SELECT ua.id, ua.association_id, a.name AS association_name, ua.status,"
                + " ua.join_date FROM user_associations ua JOIN associations a ON a.id = ua.association_id"
                + " WHERE ua.user_id = ? ORDER BY ua.id", id).stream().map(DataReviewService::lowerKeys).toList());
        return row;
    }

    private Map<String, Object> legacyMember(Long memberId) {
        return memberId == null ? null : first("SELECT * FROM members WHERE id = ?", memberId);
    }

    // What the old archive said, turned into membership fields for the user to check.
    static Map<String, String> suggestedMembership(Map<String, Object> legacy) {
        Map<String, String> suggestion = new LinkedHashMap<>();
        if (legacy == null) {
            suggestion.put("status", "ACTIVE");
            suggestion.put("role", "MEMBER");
            return suggestion;
        }
        String status = Objects.toString(legacy.get("membership_status"), "").toUpperCase(Locale.ROOT);
        suggestion.put("status", Set.of("ACTIVE", "EXPIRED", "SUSPENDED", "RESIGNED").contains(status) ? status : "ACTIVE");
        String type = Objects.toString(legacy.get("member_type"), "").toLowerCase(Locale.ROOT);
        String role = type.contains("vice") ? "VICE_PRESIDENT"
                : type.contains("president") ? "PRESIDENT"
                : type.contains("tesorier") ? "TREASURER"
                : type.contains("segretari") ? "SECRETARY"
                : type.contains("fondator") ? "FOUNDER"
                : type.contains("onorari") ? "HONORARY"
                : type.contains("consiglier") ? "COUNCILLOR" : "MEMBER";
        suggestion.put("role", role);
        String created = Objects.toString(legacy.get("created_at"), "");
        suggestion.put("joinDate", created.length() >= 10 ? created.substring(0, 10) : "");
        return suggestion;
    }

    private Map<String, Object> membershipPerson(Long membershipId) {
        if (membershipId == null) {
            return null;
        }
        return first("SELECT ua.id AS membership_id, u.id AS user_id, u.first_name, u.last_name, u.tax_code"
                + " FROM user_associations ua JOIN users u ON u.id = ua.user_id WHERE ua.id = ?", membershipId);
    }

    private Map<String, Object> legacyParticipantMembership(Long participantId) {
        return first("SELECT ua.id AS membership_id, u.id AS user_id, u.first_name, u.last_name, u.tax_code"
                + " FROM assembly_participants p JOIN assemblies a ON a.id = p.assembly_id"
                + " JOIN member_user_map map ON map.member_id = p.member_id"
                + " JOIN user_associations ua ON ua.user_id = map.user_id AND ua.association_id = a.association_id"
                + " JOIN users u ON u.id = ua.user_id WHERE p.id = ?", participantId);
    }

    private Map<String, Object> first(String sql, Object id) {
        List<Map<String, Object>> rows = jdbc.queryForList(sql, id);
        return rows.isEmpty() ? null : lowerKeys(rows.get(0));
    }

    // Dates come back as SQLite stores them (epoch millis or text) or as MariaDB DATE: the UI gets ISO dates.
    private static Map<String, Object> lowerKeys(Map<String, Object> row) {
        Map<String, Object> copy = new LinkedHashMap<>();
        row.forEach((key, value) -> {
            String name = key.toLowerCase(Locale.ROOT);
            Object shown = value instanceof java.sql.Date d ? d.toLocalDate().toString() : value;
            if (value != null && !(value instanceof java.sql.Date) && (name.endsWith("_date") || "date".equals(name))) {
                try {
                    shown = LenientDates.date(String.valueOf(value)).toString();
                } catch (RuntimeException unreadable) {
                    shown = String.valueOf(value);
                }
            }
            copy.put(name, shown);
        });
        return copy;
    }

    private static String blank(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String required(String value) {
        String text = blank(value);
        if (text == null) {
            throw new LocalizedException("transfer.nameRequired");
        }
        return text;
    }

    private static LocalDate date(Map<String, String> data, String key) {
        String value = blank(data.get(key));
        try {
            return value == null ? null : LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            throw new LocalizedException("transfer.invalidDate", key);
        }
    }
}
