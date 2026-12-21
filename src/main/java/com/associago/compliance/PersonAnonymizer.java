package com.associago.compliance;

import com.associago.user.User;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.InvalidPathException;
import java.nio.file.Path;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Soft anonymization of a person (ADR-007, TRD-DAT-034, BACKEND_SCHEMA §9.4): the record and its id stay, so
 * accounting entries, memberships and the audit log keep their references, while everything that identifies the
 * person goes. The legal members register is not touched: the law requires its names for the life of the
 * association. Health data (medical certificates and their files) are deleted. Each person gets an ANONYMIZE
 * entry in the audit log, which never holds field values.
 */
@Service
public class PersonAnonymizer {

    /** Prefix of the surname that replaces a person's name; the id keeps it unique and traceable in the books. */
    public static final String PLACEHOLDER = "ANON-";

    private static final Logger log = LoggerFactory.getLogger(PersonAnonymizer.class);
    // Older member records of the same person (before the single registry) and their links.
    private static final String LEGACY_MEMBERS = "SELECT legacy_member_id FROM users WHERE id = ? AND legacy_member_id IS NOT NULL"
            + " UNION SELECT member_id FROM member_user_map WHERE user_id = ?";

    @PersistenceContext
    private EntityManager entities;

    private final JdbcTemplate jdbc;
    private final AuditService audit;
    private final Clock clock;

    @Autowired
    public PersonAnonymizer(JdbcTemplate jdbc, AuditService audit) {
        this(jdbc, audit, Clock.systemUTC());
    }

    PersonAnonymizer(JdbcTemplate jdbc, AuditService audit, Clock clock) {
        this.jdbc = jdbc;
        this.audit = audit;
        this.clock = clock;
    }

    /** The surname an anonymized person shows, e.g. ANON-000042. */
    public static String placeholder(long userId) {
        return PLACEHOLDER + String.format("%06d", userId);
    }

    /**
     * Anonymizes one person; returns false when the person does not exist or was already anonymized.
     * {@code reason} goes in the audit entry (for example the retention rule that applied).
     */
    @Transactional
    public boolean anonymize(long userId, Long associationId, String reason) {
        User person = entities.find(User.class, userId);
        if (person == null || person.getAnonymizedAt() != null) {
            return false;
        }
        String name = placeholder(userId);
        List<Long> legacy = jdbc.queryForList(LEGACY_MEMBERS, Long.class, userId, userId);

        deleteMedicalCertificates(userId, legacy);
        jdbc.update("UPDATE volunteers SET skills = NULL, availability = NULL, notes = NULL WHERE user_id = ?", userId);
        jdbc.update("UPDATE communication_recipients SET email = '', name = ? WHERE user_id = ?", name, userId);
        jdbc.update("UPDATE event_participants SET guest_name = NULL, guest_email = NULL, notes = NULL WHERE user_id = ?", userId);
        jdbc.update("UPDATE activity_participants SET notes = NULL WHERE user_id = ?", userId);
        jdbc.update("UPDATE user_associations SET notes = NULL WHERE user_id = ?", userId);
        jdbc.update("UPDATE data_subject_requests SET subject_name = ? WHERE user_id = ?", name, userId);
        jdbc.update("UPDATE person_merges SET snapshot = NULL WHERE survivor_user_id = ? OR merged_user_id = ?", userId, userId);
        for (Long member : legacy) {
            jdbc.update("UPDATE members SET first_name = '', last_name = ?, email = NULL, phone = NULL, address = NULL,"
                    + " fiscal_code = NULL, birth_date = NULL WHERE id = ?", name, member);
        }

        person.setFirstName("");
        person.setLastName(name);
        person.setTaxCode(null);
        person.setEmail(null);
        person.setPhone(null);
        person.setBirthDate(null);
        person.setBirthPlace(null);
        person.setGender(null);
        person.setAddress(null);
        person.setCity(null);
        person.setZipCode(null);
        LocalDateTime now = LocalDateTime.now(clock.withZone(ZoneOffset.UTC));
        person.setAnonymizedAt(now);
        person.setUpdatedAt(now);
        entities.flush();
        audit.record(associationId, "ANONYMIZE", "User", userId, reason);
        return true;
    }

    private void deleteMedicalCertificates(long userId, List<Long> legacy) {
        StringBuilder where = new StringBuilder("user_id = ?");
        Object[] args = new Object[legacy.size() + 1];
        args[0] = userId;
        for (int i = 0; i < legacy.size(); i++) {
            where.append(i == 0 ? " OR member_id IN (?" : ", ?");
            args[i + 1] = legacy.get(i);
        }
        if (!legacy.isEmpty()) {
            where.append(')');
        }
        List<String> files = jdbc.queryForList("SELECT file_path FROM medical_certificates WHERE (" + where
                + ") AND file_path IS NOT NULL", String.class, args);
        jdbc.update("DELETE FROM medical_certificates WHERE " + where, args);
        if (files.isEmpty()) {
            return;
        }
        // Files go only once the rows are gone for good: a rolled-back anonymization keeps them.
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    deleteFiles(files);
                }
            });
        } else {
            deleteFiles(files);
        }
    }

    private static void deleteFiles(List<String> files) {
        for (String file : files) {
            try {
                Files.deleteIfExists(Path.of(file));
            } catch (IOException | InvalidPathException e) {
                // The row is gone either way; a file the app cannot remove is reported, not fatal.
                log.warn("Medical certificate file of an anonymized person not deleted: {}", e.getMessage());
            }
        }
    }
}
