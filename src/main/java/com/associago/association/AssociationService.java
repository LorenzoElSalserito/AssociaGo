package com.associago.association;

import com.associago.shared.i18n.LocalizedException;
import com.associago.association.repository.AssociationRepository;
import com.associago.security.dto.AuthRecoveryAssociationDTO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

@Service
public class AssociationService {

    private static final Pattern BCRYPT_PATTERN = Pattern.compile("^\\$2[aby]\\$\\d{2}\\$.{53}$");

    private final AssociationRepository associationRepository;
    private final PasswordEncoder passwordEncoder;

    @Autowired
    public AssociationService(AssociationRepository associationRepository, PasswordEncoder passwordEncoder) {
        this.associationRepository = associationRepository;
        this.passwordEncoder = passwordEncoder;
    }

    /** Associations in use; archived ones are left out (S-03). */
    public List<Association> findAll() {
        return findAll(false);
    }

    public List<Association> findAll(boolean includeArchived) {
        return associationRepository.findAll().stream()
                .filter(association -> includeArchived || !association.isArchived())
                .toList();
    }

    public Optional<Association> findById(Long id) {
        return associationRepository.findById(id);
    }

    public Optional<Association> findBySlug(String slug) {
        return associationRepository.findBySlug(slug);
    }

    public List<AuthRecoveryAssociationDTO> findRecoverableAssociations() {
        return findAll().stream()
                .map(association -> new AuthRecoveryAssociationDTO(
                        association.getId(),
                        association.getName(),
                        association.getEmail(),
                        association.getType()
                ))
                .toList();
    }

    @Transactional
    public Association create(Association association) {
        if (associationRepository.findBySlug(association.getSlug()).isPresent()) {
            throw new LocalizedException("error.association.slugExists");
        }
        // Hash the password before saving
        if (association.getPassword() != null && !association.getPassword().isEmpty()) {
            association.setPassword(encodePasswordIfNeeded(association.getPassword()));
        }
        return associationRepository.save(association);
    }

    public boolean passwordMatches(String rawPassword, String storedPassword) {
        if (rawPassword == null || storedPassword == null || storedPassword.isEmpty()) {
            return false;
        }
        if (isBcryptHash(storedPassword)) {
            return passwordEncoder.matches(rawPassword, storedPassword);
        }
        return rawPassword.equals(storedPassword);
    }

    @Transactional
    public Association resetPasswordWithFiscalCode(Long associationId, String fiscalCode, String newPassword) {
        if (newPassword == null || newPassword.length() < 6) {
            throw new LocalizedException("error.association.passwordShort");
        }
        return associationRepository.findById(associationId)
                .map(association -> {
                    if (!sameNormalizedCode(fiscalCode, association.getTaxCode())) {
                        throw new LocalizedException("error.association.fiscalCodeMismatch");
                    }
                    association.setPassword(passwordEncoder.encode(newPassword));
                    return associationRepository.save(association);
                })
                .orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    @Transactional
    public void upgradePasswordHash(Long id, String rawPassword) {
        associationRepository.findById(id).ifPresent(association -> {
            if (!isBcryptHash(association.getPassword()) && passwordMatches(rawPassword, association.getPassword())) {
                association.setPassword(passwordEncoder.encode(rawPassword));
                associationRepository.save(association);
            }
        });
    }

    @Transactional
    public Association update(Long id, Association updatedAssociation) {
        return associationRepository.findById(id)
                .map(existing -> {
                    // Update fields
                    existing.setName(updatedAssociation.getName());
                    existing.setEmail(updatedAssociation.getEmail());
                    existing.setTaxCode(updatedAssociation.getTaxCode());
                    existing.setVatNumber(updatedAssociation.getVatNumber());
                    existing.setType(updatedAssociation.getType());
                    existing.setAddress(updatedAssociation.getAddress());
                    existing.setCity(updatedAssociation.getCity());
                    existing.setProvince(updatedAssociation.getProvince());
                    existing.setZipCode(updatedAssociation.getZipCode());
                    existing.setPhone(updatedAssociation.getPhone());
                    existing.setDescription(updatedAssociation.getDescription());
                    
                    existing.setPresident(updatedAssociation.getPresident());
                    existing.setVicePresident(updatedAssociation.getVicePresident());
                    existing.setSecretary(updatedAssociation.getSecretary());
                    existing.setTreasurer(updatedAssociation.getTreasurer());
                    
                    existing.setFoundationDate(updatedAssociation.getFoundationDate());
                    existing.setMembershipNumberFormat(updatedAssociation.getMembershipNumberFormat());
                    existing.setBaseMembershipFee(updatedAssociation.getBaseMembershipFee());
                    
                    // DB Config
                    existing.setUseRemoteDb(updatedAssociation.isUseRemoteDb());
                    existing.setDbType(updatedAssociation.getDbType());
                    existing.setDbHost(updatedAssociation.getDbHost());
                    existing.setDbPort(updatedAssociation.getDbPort());
                    existing.setDbName(updatedAssociation.getDbName());
                    existing.setDbUser(updatedAssociation.getDbUser());
                    existing.setDbPassword(updatedAssociation.getDbPassword());
                    existing.setDbSsl(updatedAssociation.isDbSsl());

                    // Logo (if provided)
                    if (updatedAssociation.getLogo() != null) {
                        existing.setLogo(updatedAssociation.getLogo());
                    }
                    
                    return associationRepository.save(existing);
                })
                .orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    @Transactional
    public void updateLogo(Long id, byte[] logoData) {
        associationRepository.findById(id).ifPresent(assoc -> {
            assoc.setLogo(logoData);
            associationRepository.save(assoc);
        });
    }

    @Transactional(readOnly = true)
    public byte[] getLogo(Long id) {
        return associationRepository.findById(id)
                .map(Association::getLogo)
                .orElse(null);
    }

    /**
     * Archives the association (S-03, B-11): it is never deleted, because its
     * accounting records must be kept. The archive is reversible with {@link #restore}.
     */
    @Transactional
    public void delete(Long id) {
        Association association = associationRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Association " + id + " not found"));
        if (!association.isArchived()) {
            association.setArchivedAt(java.time.LocalDateTime.now());
            association.setActive(false);
            associationRepository.save(association);
        }
    }

    @Transactional
    public Association restore(Long id) {
        Association association = associationRepository.findById(id)
                .orElseThrow(() -> new jakarta.persistence.EntityNotFoundException("Association " + id + " not found"));
        association.setArchivedAt(null);
        association.setActive(true);
        return associationRepository.save(association);
    }

    private String encodePasswordIfNeeded(String password) {
        if (isBcryptHash(password)) {
            return password;
        }
        return passwordEncoder.encode(password);
    }

    private boolean isBcryptHash(String password) {
        return password != null && BCRYPT_PATTERN.matcher(password).matches();
    }

    /** Whether the code is the tax code of the association (recovery of access, TRD-SEC-007). */
    @Transactional(readOnly = true)
    public boolean taxCodeMatches(Long associationId, String fiscalCode) {
        return associationRepository.findById(associationId)
                .map(association -> sameNormalizedCode(fiscalCode, association.getTaxCode()))
                .orElse(false);
    }

    private boolean sameNormalizedCode(String submittedCode, String storedCode) {
        String submitted = normalizeCode(submittedCode);
        String stored = normalizeCode(storedCode);
        return !submitted.isEmpty() && submitted.equals(stored);
    }

    private String normalizeCode(String value) {
        return value == null ? "" : value.trim().replaceAll("\\s+", "").toUpperCase();
    }
}
