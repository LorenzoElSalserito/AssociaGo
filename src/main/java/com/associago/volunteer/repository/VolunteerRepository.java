package com.associago.volunteer.repository;

import com.associago.volunteer.Volunteer;
import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface VolunteerRepository extends CrudRepository<Volunteer, Long> {
    java.util.List<Volunteer> findByAssociationId(Long associationId);
    /** Association ids of a person's volunteer records, without loading foreign rows. */
    @org.springframework.data.jpa.repository.Query("select v.associationId from Volunteer v where v.userId = :userId")
    java.util.List<Long> findAssociationIdsByUserId(@org.springframework.data.repository.query.Param("userId") Long userId);
}
