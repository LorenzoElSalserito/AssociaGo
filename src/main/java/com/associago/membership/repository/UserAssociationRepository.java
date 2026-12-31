package com.associago.membership.repository;

import com.associago.membership.UserAssociation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface UserAssociationRepository extends JpaRepository<UserAssociation, Long> {
    List<UserAssociation> findByAssociationId(Long associationId);
    List<UserAssociation> findByUserId(Long userId);

    /** Association ids of a person's memberships, without loading rows the tenant guard would refuse. */
    @org.springframework.data.jpa.repository.Query("select ua.association.id from UserAssociation ua where ua.user.id = :userId")
    List<Long> findAssociationIdsByUserId(@org.springframework.data.repository.query.Param("userId") Long userId);
    Optional<UserAssociation> findByUserIdAndAssociationId(Long userId, Long associationId);

    /** B-22: memberships of the association with this card number (case and spaces ignored). */
    @org.springframework.data.jpa.repository.Query("select ua from UserAssociation ua where ua.association.id = :associationId"
            + " and upper(trim(ua.membershipCardNumber)) = upper(trim(:number))")
    List<UserAssociation> findByCardNumber(@org.springframework.data.repository.query.Param("associationId") Long associationId,
                                           @org.springframework.data.repository.query.Param("number") String number);

    /** B-16: assembly votes and attendance recorded for the membership (minutes: kept, so the membership is too). */
    @org.springframework.data.jpa.repository.Query(nativeQuery = true, value = "SELECT"
            + " (SELECT count(*) FROM assembly_votes WHERE user_association_id = :id)"
            + " + (SELECT count(*) FROM assembly_participants WHERE user_association_id = :id)")
    long countAssemblyRecords(@org.springframework.data.repository.query.Param("id") Long membershipId);

    /** B-16: the same, for every membership of a person. */
    @org.springframework.data.jpa.repository.Query(nativeQuery = true, value = "SELECT"
            + " (SELECT count(*) FROM assembly_votes v JOIN user_associations ua ON ua.id = v.user_association_id WHERE ua.user_id = :userId)"
            + " + (SELECT count(*) FROM assembly_participants p JOIN user_associations ua ON ua.id = p.user_association_id WHERE ua.user_id = :userId)")
    long countAssemblyRecordsOfPerson(@org.springframework.data.repository.query.Param("userId") Long userId);
    long countByAssociationIdAndStatus(Long associationId, String status);
    long countByAssociationIdAndStatusNotIn(Long associationId, java.util.Collection<String> statuses);
    long countByAssociationIdAndStatusIn(Long associationId, java.util.Collection<String> statuses);
    long countByAssociationIdAndJoinDateBetween(Long associationId, java.time.LocalDate from, java.time.LocalDate to);
}
