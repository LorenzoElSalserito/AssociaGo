package com.associago.certificate;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface IssuedCertificateRepository extends JpaRepository<IssuedCertificate, Long> {
    List<IssuedCertificate> findByAssociationId(Long associationId);
    List<IssuedCertificate> findByActivityId(Long activityId);
    List<IssuedCertificate> findByEventId(Long eventId);
    List<IssuedCertificate> findByUserId(Long userId);
    long countByAssociationId(Long associationId);
    Optional<IssuedCertificate> findByVerificationCode(String verificationCode);
    List<IssuedCertificate> findByCertificateNumberAndChecksum(String certificateNumber, String checksum);
}
