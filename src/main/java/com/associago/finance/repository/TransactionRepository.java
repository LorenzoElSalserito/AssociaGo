package com.associago.finance.repository;

import com.associago.finance.Transaction;
import com.associago.finance.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long>, JpaSpecificationExecutor<Transaction> {
    List<Transaction> findByAssociationId(Long associationId);
    List<Transaction> findByDateBetween(LocalDate startDate, LocalDate endDate);

    List<Transaction> findByAssociationIdAndDateBetween(Long associationId, LocalDate startDate, LocalDate endDate);
    
    // Totals are always per association (S-05). SQLite sums DECIMAL as floating point (S-12),
    // so callers get the value rounded to cents through sumAmount().
    @Query("SELECT SUM(t.amount) FROM Transaction t WHERE t.associationId = :associationId AND t.type = :type"
            + " AND t.date BETWEEN :startDate AND :endDate")
    BigDecimal sumRaw(@Param("associationId") Long associationId, @Param("type") TransactionType type,
                      @Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    /** Sum of one association's amounts of a type in a date range, in cents, never null. */
    default BigDecimal sumAmount(Long associationId, TransactionType type, LocalDate startDate, LocalDate endDate) {
        BigDecimal sum = sumRaw(associationId, type, startDate, endDate);
        return (sum == null ? BigDecimal.ZERO : sum).setScale(2, java.math.RoundingMode.HALF_UP);
    }
}
