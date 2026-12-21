package com.associago.finance;

import com.associago.finance.dto.TransactionCreateDTO;
import com.associago.finance.dto.TransactionDTO;
import com.associago.finance.mapper.TransactionMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import jakarta.persistence.criteria.Predicate;

@RestController
@RequestMapping("/api/v1/finance")
public class FinancialController {

    private final FinancialService financialService;
    @Autowired
    private com.associago.shared.tenant.AssociationScope associationScope;

    @Autowired
    public FinancialController(FinancialService financialService) {
        this.financialService = financialService;
    }

    @PostMapping("/transactions")
    public TransactionDTO createTransaction(@RequestBody TransactionCreateDTO dto) {
        Transaction entity = TransactionMapper.toEntity(dto);
        Transaction saved = financialService.saveTransaction(entity);
        return TransactionMapper.toDTO(saved);
    }

    @PutMapping("/transactions/{id}")
    public ResponseEntity<TransactionDTO> updateTransaction(@PathVariable Long id, @RequestBody TransactionCreateDTO dto) {
        try {
            Transaction entity = TransactionMapper.toEntity(dto);
            Transaction updated = financialService.updateTransaction(id, entity);
            return ResponseEntity.ok(TransactionMapper.toDTO(updated));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @DeleteMapping("/transactions/{id}")
    public ResponseEntity<Void> deleteTransaction(@PathVariable Long id) {
        financialService.deleteTransaction(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/transactions")
    public List<TransactionDTO> getAllTransactions(
            @RequestParam(required = false) TransactionType type,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Long eventId,
            @RequestParam(required = false) Long activityId,
            @RequestParam(required = false) Long membershipId,
            @RequestParam(required = false) Long inventoryItemId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        Long associationId = associationScope.required();
        Specification<Transaction> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            // Always scoped to the active association (S-05).
            predicates.add(cb.equal(root.get("associationId"), associationId));

            if (type != null) {
                predicates.add(cb.equal(root.get("type"), type));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("categoryId"), categoryId));
            }
            if (eventId != null) {
                predicates.add(cb.equal(root.get("eventId"), eventId));
            }
            if (activityId != null) {
                predicates.add(cb.equal(root.get("activityId"), activityId));
            }
            if (membershipId != null) {
                predicates.add(cb.equal(root.get("membershipId"), membershipId));
            }
            if (inventoryItemId != null) {
                predicates.add(cb.equal(root.get("inventoryItemId"), inventoryItemId));
            }
            if (startDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("date"), startDate));
            }
            if (endDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("date"), endDate));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return financialService.getTransactions(spec).stream()
                .map(TransactionMapper::toDTO)
                .toList();
    }

    @GetMapping("/journal-entries")
    public List<JournalEntry> getJournalEntries(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        // The association comes from the request scope, never from a parameter (S-05).
        return financialService.getJournalEntries(associationScope.required(), startDate, endDate);
    }

    @GetMapping("/yoy-comparison")
    public ResponseEntity<Map<String, BigDecimal>> getYoyComparison(@RequestParam(defaultValue = "2024") int year) {
        return ResponseEntity.ok(financialService.getYearOverYearComparison(associationScope.required(), year));
    }

    @GetMapping("/comparison")
    public ResponseEntity<Map<String, BigDecimal>> getCustomComparison(
            @RequestParam int year1,
            @RequestParam int year2
    ) {
        return ResponseEntity.ok(financialService.getCustomComparison(associationScope.required(), year1, year2));
    }
}
