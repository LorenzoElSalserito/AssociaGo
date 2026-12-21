package com.associago.member;

import com.associago.membership.UserAssociation;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.member.repository.MemberConsentRepository;
import com.associago.shared.i18n.LocalizedException;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

/**
 * The members of an association, read from the single person registry
 * (ADR-015): a member is a person ({@code users}) with a membership
 * ({@code user_associations}). The legacy {@code members} table is no longer
 * written; {@link Member} objects returned here are views, never saved.
 */
@Service
@Transactional(readOnly = true)
public class MemberService {

    private final UserAssociationRepository memberships;
    private final UserRepository users;
    private final MemberConsentRepository consentRepository;

    public MemberService(UserAssociationRepository memberships, UserRepository users,
                         MemberConsentRepository consentRepository) {
        this.memberships = memberships;
        this.users = users;
        this.consentRepository = consentRepository;
    }

    /** Members of the association, by last and first name. The id of each view is the person id. */
    public List<Member> getMembers(Long associationId) {
        return memberships.findByAssociationId(associationId).stream()
                .map(MemberService::view)
                .sorted(Comparator.comparing((Member m) -> lower(m.getLastName())).thenComparing(m -> lower(m.getFirstName())))
                .toList();
    }

    /** The person as a member of the association, if they are one. */
    public Optional<Member> getMember(Long userId, Long associationId) {
        return memberships.findByUserIdAndAssociationId(userId, associationId).map(MemberService::view);
    }

    /** The member a membership names (membership card). */
    public Optional<Member> getByMembership(Long membershipId) {
        return memberships.findById(membershipId).map(MemberService::view);
    }

    /** A person, member or not (receipts may be issued to anyone). */
    public Optional<Member> getPerson(Long userId) {
        return users.findById(userId).map(user -> view(user, null));
    }

    /**
     * Persons that may already be the one being entered: same tax code (the
     * same person for sure) or same email (to be checked by the user).
     */
    public List<Member> findDuplicates(String email, String fiscalCode) {
        List<Member> duplicates = new ArrayList<>();
        if (fiscalCode != null && !fiscalCode.isBlank()) {
            users.findByTaxCode(fiscalCode.trim().toUpperCase(Locale.ROOT)).ifPresent(u -> duplicates.add(view(u, null)));
        }
        if (email != null && !email.isBlank()) {
            users.findByEmailIgnoreCase(email.trim()).filter(u -> duplicates.stream().noneMatch(d -> d.getId().equals(u.getId())))
                    .ifPresent(u -> duplicates.add(view(u, null)));
        }
        return duplicates;
    }

    // --- Consents (GDPR) ---

    public List<MemberConsent> getConsents(Long userId, Long associationId) {
        return consentRepository.findByUserIdAndAssociationId(userId, associationId);
    }

    /**
     * Records a consent of a member of the association (TRD-MEM-005, DAT-032): a known type, a lawful basis
     * (consent when none is given) and an optional end in the future.
     */
    @Transactional
    public MemberConsent grantConsent(Long userId, Long associationId, String consentType, String lawfulBasis,
                                      LocalDateTime expiresAt) {
        if (memberships.findByUserIdAndAssociationId(userId, associationId).isEmpty()) {
            throw new LocalizedException("error.notFound");
        }
        if (expiresAt != null && !expiresAt.isAfter(LocalDateTime.now())) {
            throw new LocalizedException("error.consent.expiryInPast");
        }
        return record(userId, associationId, consentType, lawfulBasis, expiresAt);
    }

    /** A consent without end for a person on file; membership is checked by the public overload. */
    @Transactional
    MemberConsent grantConsent(Long userId, Long associationId, String consentType, String lawfulBasis) {
        return record(userId, associationId, consentType, lawfulBasis, null);
    }

    private MemberConsent record(Long userId, Long associationId, String consentType, String lawfulBasis,
                                 LocalDateTime expiresAt) {
        if (users.findById(userId).isEmpty()) {
            throw new LocalizedException("error.notFound");
        }
        ConsentType type = ConsentType.of(consentType);
        if (type == null) {
            throw new LocalizedException("error.consent.invalidType");
        }
        LawfulBasis basis = lawfulBasis == null || lawfulBasis.isBlank() ? LawfulBasis.CONSENT : LawfulBasis.of(lawfulBasis);
        if (basis == null) {
            throw new LocalizedException("error.consent.invalidBasis");
        }
        LocalDateTime now = LocalDateTime.now();
        MemberConsent consent = new MemberConsent();
        consent.setUserId(userId);
        consent.setAssociationId(associationId);
        consent.setConsentType(type.name());
        consent.setLawfulBasis(basis.name());
        consent.setGranted(true);
        consent.setGrantedAt(now);
        consent.setExpiresAt(expiresAt);
        consent.setCreatedAt(now);
        consent.setUpdatedAt(now);
        return consentRepository.save(consent);
    }

    /** Withdraws a consent of the association; another association's consent is not found. */
    @Transactional
    public MemberConsent revokeConsent(Long consentId, Long associationId) {
        consentRepository.findById(consentId)
                .filter(consent -> associationId.equals(consent.getAssociationId()))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        return revokeConsent(consentId);
    }

    /** Withdraws a consent by id, whatever its association: callers check the scope first. */
    @Transactional
    MemberConsent revokeConsent(Long consentId) {
        return consentRepository.findById(consentId).map(consent -> {
            if (consent.getRevokedAt() == null) {
                consent.setGranted(false);
                consent.setRevokedAt(LocalDateTime.now());
                consent.setUpdatedAt(LocalDateTime.now());
            }
            return consentRepository.save(consent);
        }).orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    /** The people of the association whose consent of this type holds at {@code now}. */
    public Set<Long> peopleWithConsent(Long associationId, ConsentType type, LocalDateTime now) {
        Set<Long> people = new HashSet<>();
        for (MemberConsent consent : consentRepository.findByAssociationId(associationId)) {
            if (consent.getUserId() != null && type.name().equals(consent.getConsentType()) && consent.isActiveAt(now)) {
                people.add(consent.getUserId());
            }
        }
        return people;
    }

    // --- Views ---

    static Member view(UserAssociation membership) {
        return view(membership.getUser(), membership);
    }

    static Member view(User user, UserAssociation membership) {
        Member member = new Member();
        member.setId(user.getId());
        member.setFirstName(user.getFirstName());
        member.setLastName(user.getLastName());
        member.setEmail(user.getEmail());
        member.setPhone(user.getPhone());
        member.setAddress(user.getAddress());
        member.setFiscalCode(user.getTaxCode());
        member.setBirthDate(user.getBirthDate());
        member.setCreatedAt(user.getCreatedAt());
        member.setUpdatedAt(user.getUpdatedAt());
        if (membership != null) {
            member.setMembershipStatus(membership.getStatus());
            member.setMemberType(membership.getRole());
            member.setMemberCategory(membership.isBoardMember() ? "board" : "ordinary");
        } else {
            member.setMembershipStatus(null);
            member.setMemberType(null);
            member.setMemberCategory(null);
        }
        member.setCompletenessScore(calculateCompleteness(member));
        return member;
    }

    /** Share of the main identity fields that are filled in (0-100). */
    static int calculateCompleteness(Member member) {
        int score = 0;
        int total = 7;
        if (filled(member.getFirstName())) score++;
        if (filled(member.getLastName())) score++;
        if (filled(member.getEmail())) score++;
        if (filled(member.getPhone())) score++;
        if (filled(member.getAddress())) score++;
        if (filled(member.getFiscalCode())) score++;
        if (member.getBirthDate() != null) score++;
        return (int) Math.round((double) score / total * 100);
    }

    private static boolean filled(String value) {
        return value != null && !value.isBlank();
    }

    private static String lower(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT);
    }
}
