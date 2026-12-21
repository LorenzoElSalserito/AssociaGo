package com.associago.stats;

import com.associago.shared.i18n.LocalizedException;
import com.associago.activity.Activity;
import com.associago.activity.repository.ActivityCostRepository;
import com.associago.activity.repository.ActivityParticipantRepository;
import com.associago.activity.repository.ActivityRepository;
import com.associago.assembly.repository.AssemblyRepository;
import com.associago.event.Event;
import com.associago.event.repository.EventRepository;
import com.associago.finance.TransactionType;
import com.associago.finance.repository.TransactionRepository;
import com.associago.membership.MembershipService;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.stats.dto.ActivityStatsDTO;
import com.associago.stats.dto.AssemblyStatsDTO;
import com.associago.stats.dto.FinancialStatsDTO;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class StatsService {

    private final UserAssociationRepository memberships;
    private final EventRepository eventRepository;
    private final TransactionRepository transactionRepository;
    private final ActivityRepository activityRepository;
    private final ActivityParticipantRepository activityParticipantRepository;
    private final ActivityCostRepository activityCostRepository;
    private final AssemblyRepository assemblyRepository;

    public StatsService(UserAssociationRepository memberships,
                        EventRepository eventRepository,
                        TransactionRepository transactionRepository,
                        ActivityRepository activityRepository,
                        ActivityParticipantRepository activityParticipantRepository,
                        ActivityCostRepository activityCostRepository,
                        AssemblyRepository assemblyRepository) {
        this.memberships = memberships;
        this.eventRepository = eventRepository;
        this.transactionRepository = transactionRepository;
        this.activityRepository = activityRepository;
        this.activityParticipantRepository = activityParticipantRepository;
        this.activityCostRepository = activityCostRepository;
        this.assemblyRepository = assemblyRepository;
    }

    public Map<String, Object> getDashboardStats(Long associationId) {
        Map<String, Object> stats = new HashMap<>();
        LocalDateTime now = LocalDateTime.now();
        LocalDate today = LocalDate.now();
        LocalDate startOfMonth = today.with(TemporalAdjusters.firstDayOfMonth());
        LocalDate endOfMonth = today.with(TemporalAdjusters.lastDayOfMonth());

        // --- Members ---
        Map<String, Object> members = new HashMap<>();
        // Memberships of this association (ADR-015); members who left are not counted.
        members.put("total", memberships.countByAssociationIdAndStatusNotIn(associationId, MembershipService.EXIT_STATUSES));
        members.put("active", memberships.countByAssociationIdAndStatus(associationId, "ACTIVE"));
        members.put("newThisMonth", memberships.countByAssociationIdAndJoinDateBetween(associationId, startOfMonth, endOfMonth));
        stats.put("members", members);

        // --- Treasury ---
        Map<String, Object> treasury = new HashMap<>();
        
        LocalDate farPast = LocalDate.of(1900, 1, 1);
        LocalDate farFuture = LocalDate.of(2100, 12, 31);

        BigDecimal totalIncome = transactionRepository.sumAmount(associationId, TransactionType.INCOME, farPast, farFuture);
        BigDecimal totalExpense = transactionRepository.sumAmount(associationId, TransactionType.EXPENSE, farPast, farFuture);

        treasury.put("balance", totalIncome.subtract(totalExpense));
        
        treasury.put("incomeMonth", transactionRepository.sumAmount(associationId, TransactionType.INCOME, startOfMonth, endOfMonth));
        treasury.put("expenseMonth", transactionRepository.sumAmount(associationId, TransactionType.EXPENSE, startOfMonth, endOfMonth));
        stats.put("treasury", treasury);

        // --- Events ---
        Map<String, Object> events = new HashMap<>();
        events.put("upcoming", eventRepository.countByAssociationIdAndStartDatetimeAfter(associationId, now));
        Event nextEvent = eventRepository.findFirstByAssociationIdAndStartDatetimeAfterOrderByStartDatetimeAsc(associationId, now);
        if (nextEvent != null) {
            Map<String, Object> nextEventMap = new HashMap<>();
            nextEventMap.put("title", nextEvent.getName());
            nextEventMap.put("date", nextEvent.getStartDatetime());
            events.put("nextEvent", nextEventMap);
        } else {
            events.put("nextEvent", null);
        }
        stats.put("events", events);

        // --- Recent Activity ---
        List<Map<String, Object>> recentActivity = new ArrayList<>();
        stats.put("recentActivity", recentActivity);

        return stats;
    }
    
    public Map<String, Object> getGeneralStats(Long associationId) {
        return getDashboardStats(associationId);
    }

    public ActivityStatsDTO getActivityStats(Long activityId) {
        Activity activity = activityRepository.findById(activityId)
                .orElseThrow(() -> new LocalizedException("error.notFound"));

        ActivityStatsDTO stats = new ActivityStatsDTO();
        stats.setActivityId(activity.getId());
        stats.setActivityName(activity.getName());
        stats.setMaxParticipants(activity.getMaxParticipants());

        // Participants
        Integer totalParticipants = activityParticipantRepository.countByActivityId(activityId);
        stats.setTotalParticipants(totalParticipants);

        // Revenue (Sum of payments from participants)
        // Note: Assuming we have a method to sum payments. If not, we iterate or use a custom query.
        // For now, let's assume a custom query exists or we implement it.
        // BigDecimal totalRevenue = activityParticipantRepository.sumAmountPaidByActivityId(activityId);
        // Fallback:
        BigDecimal totalRevenue = BigDecimal.ZERO; // Placeholder, needs repo method
        stats.setTotalRevenue(totalRevenue);

        // Costs
        // BigDecimal totalCosts = activityCostRepository.sumAmountByActivityId(activityId);
        BigDecimal totalCosts = BigDecimal.ZERO; // Placeholder
        stats.setTotalCosts(totalCosts);

        // Net Profit
        stats.setNetProfit(totalRevenue.subtract(totalCosts));

        // Margins
        if (totalRevenue.compareTo(BigDecimal.ZERO) > 0) {
            stats.setProfitMargin(stats.getNetProfit().divide(totalRevenue, 2, RoundingMode.HALF_UP).doubleValue() * 100);
        } else {
            stats.setProfitMargin(0.0);
        }

        // Occupancy
        if (activity.getMaxParticipants() != null && activity.getMaxParticipants() > 0) {
            stats.setOccupancyRate((double) totalParticipants / activity.getMaxParticipants() * 100);
        } else {
            stats.setOccupancyRate(0.0);
        }

        return stats;
    }

    public AssemblyStatsDTO getAssemblyStats(Long assemblyId) {
        // Placeholder implementation
        return new AssemblyStatsDTO();
    }

    public FinancialStatsDTO getFinancialStats(Long associationId, int year) {
        // Placeholder implementation
        return new FinancialStatsDTO();
    }
}
