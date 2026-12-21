package com.associago.membership;

import com.associago.shared.i18n.LocalizedException;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.notification.NotificationService;
import com.associago.user.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class MembershipService {

    private final UserAssociationRepository userAssociationRepository;
    private final NotificationService notificationService;

    @Autowired
    public MembershipService(UserAssociationRepository userAssociationRepository, NotificationService notificationService) {
        this.userAssociationRepository = userAssociationRepository;
        this.notificationService = notificationService;
    }

    public List<UserAssociation> findByAssociationId(Long associationId) {
        return userAssociationRepository.findByAssociationId(associationId);
    }

    public Optional<UserAssociation> findById(Long id) {
        return userAssociationRepository.findById(id);
    }

    @Transactional
    public UserAssociation save(UserAssociation membership) {
        checkCardNumber(membership);
        return userAssociationRepository.save(membership);
    }

    /**
     * B-22: a card number identifies one membership of the association. A blank
     * number is no number; another membership with the same number (case and
     * spaces ignored) is refused with its holder's name.
     */
    public void checkCardNumber(UserAssociation membership) {
        String number = membership.getMembershipCardNumber();
        if (number == null || number.isBlank()) {
            membership.setMembershipCardNumber(null);
            return;
        }
        membership.setMembershipCardNumber(number.trim());
        if (membership.getAssociation() == null || membership.getAssociation().getId() == null) {
            return;
        }
        userAssociationRepository.findByCardNumber(membership.getAssociation().getId(), number.trim()).stream()
                .filter(other -> !other.getId().equals(membership.getId()))
                .findFirst()
                .ifPresent(other -> {
                    User holder = other.getUser();
                    throw new com.associago.shared.i18n.LocalizedException("membership.cardNumberInUse", number.trim(),
                            holder == null ? "" : holder.getLastName() + " " + holder.getFirstName());
                });
    }

    @Transactional
    public void deleteById(Long id) {
        // B-16: votes and attendance are part of the minutes; the membership ends with "cease" instead.
        if (userAssociationRepository.countAssemblyRecords(id) > 0) {
            throw new com.associago.shared.i18n.LocalizedException("membership.hasAssemblyRecords");
        }
        userAssociationRepository.deleteById(id);
    }

    /** Exit statuses recorded in the members register (ADR-015). */
    public static final java.util.Set<String> EXIT_STATUSES = java.util.Set.of("RESIGNED", "EXCLUDED", "DECEASED");

    /**
     * Ends a membership without deleting it: the members register keeps the
     * person with the exit date and reason, as the law requires.
     */
    @Transactional
    public UserAssociation cease(Long membershipId, String status, LocalDate exitDate, String exitReason) {
        if (!EXIT_STATUSES.contains(status)) {
            throw new com.associago.shared.i18n.LocalizedException("membership.invalidExitStatus");
        }
        UserAssociation membership = userAssociationRepository.findById(membershipId)
                .orElseThrow(() -> new com.associago.shared.i18n.LocalizedException("error.notFound"));
        if (EXIT_STATUSES.contains(membership.getStatus())) {
            throw new com.associago.shared.i18n.LocalizedException("membership.alreadyCeased");
        }
        LocalDate date = exitDate == null ? LocalDate.now() : exitDate;
        if (membership.getJoinDate() != null && date.isBefore(membership.getJoinDate())) {
            throw new com.associago.shared.i18n.LocalizedException("membership.exitBeforeJoin");
        }
        membership.setStatus(status);
        membership.setExitDate(date);
        membership.setExitReason(exitReason == null || exitReason.isBlank() ? null : exitReason.trim());
        return userAssociationRepository.save(membership);
    }

    /** Readmits a member who left: the register records a REINSTATEMENT. */
    @Transactional
    public UserAssociation reinstate(Long membershipId) {
        UserAssociation membership = userAssociationRepository.findById(membershipId)
                .orElseThrow(() -> new com.associago.shared.i18n.LocalizedException("error.notFound"));
        if (!EXIT_STATUSES.contains(membership.getStatus())) {
            throw new com.associago.shared.i18n.LocalizedException("membership.notCeased");
        }
        membership.setStatus("ACTIVE");
        membership.setExitDate(null);
        membership.setExitReason(null);
        return userAssociationRepository.save(membership);
    }

    @Transactional
    public UserAssociation renewMembership(Long membershipId, LocalDate newExpirationDate) {
        return userAssociationRepository.findById(membershipId).map(membership -> {
            membership.setExpirationDate(newExpirationDate);
            membership.setLastRenewalDate(LocalDate.now());
            membership.setStatus("ACTIVE");
            
            notifyMembership(membership, "notifications.messages.membershipRenewed", newExpirationDate, "INFO");
            
            return userAssociationRepository.save(membership);
        }).orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    @Scheduled(cron = "0 0 1 * * ?") // Run every day at 1 AM
    @Transactional
    public void checkAndUpdateStatus() {
        List<UserAssociation> all = userAssociationRepository.findAll();
        LocalDate now = LocalDate.now();
        
        for (UserAssociation ua : all) {
            // Check for expiration
            if (ua.getExpirationDate() != null && ua.getExpirationDate().isBefore(now) && "ACTIVE".equals(ua.getStatus())) {
                ua.setStatus("EXPIRED");
                userAssociationRepository.save(ua);
                
                notifyMembership(ua, "notifications.messages.membershipExpired", ua.getExpirationDate(), "WARNING");
            }
            
            // Check for upcoming expiration (e.g., in 7 days)
            if (ua.getExpirationDate() != null && "ACTIVE".equals(ua.getStatus())) {
                LocalDate warningDate = ua.getExpirationDate().minusDays(7);
                if (now.equals(warningDate)) {
                    notifyMembership(ua, "notifications.messages.membershipExpiring", ua.getExpirationDate(), "REMINDER");
                }
            }
        }
    }

    private void notifyMembership(UserAssociation membership, String key, LocalDate date, String type) {
        User user = membership.getUser();
        String name = user == null ? "" : ((user.getFirstName() == null ? "" : user.getFirstName()) + " "
                + (user.getLastName() == null ? "" : user.getLastName())).trim();
        notificationService.notifyAssociation(
            membership.getAssociation() != null ? membership.getAssociation().getId() : null,
            user != null ? user.getId() : null,
            key,
            Map.of("name", name, "date", date == null ? "" : date.toString()),
            type,
            "MEMBERSHIP",
            membership.getId()
        );
    }
}
