package com.associago.review;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface DataReviewRepository extends JpaRepository<DataReviewItem, Long> {

    /** The association's items and the person items shared by every association. */
    @Query("SELECT i FROM DataReviewItem i WHERE i.status = :status"
            + " AND (i.associationId = :associationId OR i.associationId IS NULL) ORDER BY i.id")
    List<DataReviewItem> findVisible(@Param("associationId") Long associationId, @Param("status") String status);

    @Query("SELECT count(i) FROM DataReviewItem i WHERE i.status = 'OPEN'"
            + " AND (i.associationId = :associationId OR i.associationId IS NULL)")
    long countOpen(@Param("associationId") Long associationId);

    @Query("SELECT i FROM DataReviewItem i WHERE i.status = 'OPEN' AND i.entityType = 'User'"
            + " AND (i.entityId IN :ids OR i.relatedId IN :ids)")
    List<DataReviewItem> findOpenAboutPersons(@Param("ids") List<Long> ids);
}
