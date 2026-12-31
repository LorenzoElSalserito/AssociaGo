package com.associago.assistant;

import com.associago.activity.Activity;
import com.associago.activity.ActivityService;
import com.associago.assembly.Assembly;
import com.associago.assembly.AssemblyService;
import com.associago.assistant.dto.LocalApiDTO;
import com.associago.assistant.dto.LocalApiDTO.ActivityPeople;
import com.associago.assistant.dto.LocalApiDTO.ActivityRow;
import com.associago.assistant.dto.LocalApiDTO.AssemblyPeople;
import com.associago.assistant.dto.LocalApiDTO.AssemblyRow;
import com.associago.assistant.dto.LocalApiDTO.AssociationPeople;
import com.associago.assistant.dto.LocalApiDTO.AssociationSummary;
import com.associago.assistant.dto.LocalApiDTO.BudgetComparison;
import com.associago.assistant.dto.LocalApiDTO.BudgetRow;
import com.associago.assistant.dto.LocalApiDTO.DeadlinePeople;
import com.associago.assistant.dto.LocalApiDTO.DeadlineRow;
import com.associago.assistant.dto.LocalApiDTO.EventPeople;
import com.associago.assistant.dto.LocalApiDTO.EventRow;
import com.associago.assistant.dto.LocalApiDTO.FinanceSummary;
import com.associago.assistant.dto.LocalApiDTO.MembershipStats;
import com.associago.assistant.dto.LocalApiDTO.Query;
import com.associago.assistant.dto.LocalApiDTO.Rows;
import com.associago.association.Association;
import com.associago.association.AssociationDeadline;
import com.associago.association.AssociationDeadlineService;
import com.associago.association.AssociationService;
import com.associago.budget.BudgetService;
import com.associago.event.Event;
import com.associago.event.EventService;
import com.associago.finance.TransactionType;
import com.associago.finance.repository.TransactionRepository;
import com.associago.membership.MembershipService;
import com.associago.membership.repository.UserAssociationRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.StreamSupport;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * What an assistant reads (TRD-AIA-005/008). Each row is built field by field: the part about people only when the
 * caller may read it, and nothing else of the entity ever leaves.
 */
@Service
@Transactional(readOnly = true)
public class AssistantReads {

    private static final int DEFAULT_LIMIT = 50;

    private final AssociationService associations;
    private final ActivityService activities;
    private final EventService events;
    private final AssociationDeadlineService deadlines;
    private final AssemblyService assemblies;
    private final TransactionRepository transactions;
    private final BudgetService budgets;
    private final UserAssociationRepository memberships;

    public AssistantReads(AssociationService associations, ActivityService activities, EventService events,
                          AssociationDeadlineService deadlines, AssemblyService assemblies,
                          TransactionRepository transactions, BudgetService budgets,
                          UserAssociationRepository memberships) {
        this.associations = associations;
        this.activities = activities;
        this.events = events;
        this.deadlines = deadlines;
        this.assemblies = assemblies;
        this.transactions = transactions;
        this.budgets = budgets;
        this.memberships = memberships;
    }

    public LocalApiDTO.Session session(AssistantCaller caller) {
        return new LocalApiDTO.Session(association(caller).getName(), caller.account().role().name(), caller.scopes());
    }

    public AssociationSummary summary(AssistantCaller caller) {
        Association a = association(caller);
        return new AssociationSummary(a.getName(), a.getType(), a.getCity(), a.getProvince(), a.getFoundationDate(),
                !people(caller) ? null : new AssociationPeople(a.getPresident(), a.getVicePresident(), a.getSecretary(),
                        a.getTreasurer(), a.getEmail(), a.getPhone(), a.getAddress(), a.getZipCode(), a.getDescription()));
    }

    public Rows<ActivityRow> activities(AssistantCaller caller, Query query) {
        boolean people = people(caller);
        return rows(activities.findByAssociationId(association(caller).getId()), query, Activity::getStartDate,
                a -> a.isActive() ? "ACTIVE" : "INACTIVE", a -> new ActivityRow(a.getId(), a.getName(), a.getCategory(),
                        a.isActive(), a.getStartDate(), a.getEndDate(), a.getStartTime(), a.getEndTime(), a.getLocation(),
                        a.getMaxParticipants(), money(a.getCost()), a.getCancellationDate(), !people ? null
                        : new ActivityPeople(a.getDescription(), a.getScheduleDetails(), a.getCancellationReason())));
    }

    public Rows<EventRow> events(AssistantCaller caller, Query query) {
        boolean people = people(caller);
        return rows(events.getAllEvents(association(caller).getId()), query, e -> day(e.getStartDatetime()), Event::getStatus,
                e -> new EventRow(e.getId(), e.getName(), e.getType(), e.getStatus(), e.getStartDatetime(), e.getEndDatetime(),
                        e.getLocation(), e.getMaxParticipants(), money(e.getCostMember()), money(e.getCostNonMember()),
                        !people ? null : new EventPeople(e.getDescription(), e.getAddress(), e.getCancellationReason())));
    }

    public Rows<DeadlineRow> deadlines(AssistantCaller caller, Query query) {
        boolean people = people(caller);
        return rows(deadlines.findByAssociationId(association(caller).getId()), query, AssociationDeadline::getDueDate,
                AssociationDeadline::getStatus, d -> new DeadlineRow(d.getId(), d.getTitle(), d.getCategory(), d.getStatus(),
                        d.getDueDate(), d.getReminderDays(), d.isRecurring(),
                        !people ? null : new DeadlinePeople(d.getDescription())));
    }

    public Rows<AssemblyRow> assemblies(AssistantCaller caller, Query query) {
        boolean people = people(caller);
        return rows(assemblies.getAllAssemblies(association(caller).getId()), query, a -> day(a.getDate()), Assembly::getStatus,
                a -> new AssemblyRow(a.getId(), a.getTitle(), a.getType(), a.getStatus(), day(a.getDate()), a.getStartTime(),
                        a.getEndTime(), a.getLocation(), a.getFirstCallQuorum(), a.getSecondCallQuorum(), a.isQuorumReached(),
                        !people ? null : new AssemblyPeople(a.getPresident(), a.getSecretary(), a.getDescription(), a.getNotes())));
    }

    public FinanceSummary finance(AssistantCaller caller, int year) {
        BigDecimal income = total(caller, TransactionType.INCOME, year);
        BigDecimal expense = total(caller, TransactionType.EXPENSE, year);
        BigDecimal previousIncome = total(caller, TransactionType.INCOME, year - 1);
        BigDecimal previousExpense = total(caller, TransactionType.EXPENSE, year - 1);
        return new FinanceSummary(year, money(income), money(expense), money(income.subtract(expense)), money(previousIncome),
                money(previousExpense), money(previousIncome.subtract(previousExpense)));
    }

    public BudgetComparison budget(AssistantCaller caller, int year) {
        return budgets.compare(caller.account().associationId(), year)
                .map(found -> new BudgetComparison(year, found.budget().getName(), found.budget().getStatus(),
                        found.lines().stream().map(line -> new BudgetRow(line.line().getLabel(), line.line().getType(),
                                money(line.line().getBudgetedAmount()), money(line.actual()),
                                money(line.actual().subtract(line.line().getBudgetedAmount())))).toList()))
                .orElseGet(() -> new BudgetComparison(year, null, null, List.of()));
    }

    public MembershipStats members(AssistantCaller caller, int year) {
        long id = caller.account().associationId();
        return new MembershipStats(year, memberships.countByAssociationIdAndStatusNotIn(id, MembershipService.EXIT_STATUSES),
                memberships.countByAssociationIdAndStatus(id, "ACTIVE"),
                memberships.countByAssociationIdAndJoinDateBetween(id, LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31)),
                memberships.countByAssociationIdAndStatusIn(id, MembershipService.EXIT_STATUSES));
    }

    private Association association(AssistantCaller caller) {
        return associations.findById(caller.account().associationId()).orElseThrow();
    }

    private static boolean people(AssistantCaller caller) {
        return caller.may(AssistantScope.PEOPLE_READ);
    }

    private BigDecimal total(AssistantCaller caller, TransactionType type, int year) {
        return transactions.sumAmount(caller.account().associationId(), type, LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31));
    }

    private static <E, R> Rows<R> rows(Iterable<E> all, Query query, Function<E, LocalDate> date, Function<E, String> status,
                                       Function<E, R> view) {
        Comparator<LocalDate> order = query.from() != null ? Comparator.naturalOrder() : Comparator.reverseOrder();
        List<E> found = StreamSupport.stream(all.spliterator(), false)
                .filter(row -> query.from() == null || (date.apply(row) != null && !date.apply(row).isBefore(query.from())))
                .filter(row -> query.to() == null || (date.apply(row) != null && !date.apply(row).isAfter(query.to())))
                .filter(row -> query.status() == null || query.status().equalsIgnoreCase(status.apply(row)))
                .sorted(Comparator.comparing(date, Comparator.nullsLast(order)))
                .toList();
        int limit = Objects.requireNonNullElse(query.limit(), DEFAULT_LIMIT);
        return new Rows<>(found.stream().limit(limit).map(view).toList(), found.size());
    }

    private static LocalDate day(LocalDateTime value) {
        return value == null ? null : value.toLocalDate();
    }

    private static String money(BigDecimal amount) {
        return amount == null ? null : amount.setScale(2, RoundingMode.HALF_UP).toPlainString();
    }
}
