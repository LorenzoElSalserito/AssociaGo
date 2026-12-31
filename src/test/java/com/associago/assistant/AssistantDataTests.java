package com.associago.assistant;

import com.associago.activity.Activity;
import com.associago.activity.repository.ActivityRepository;
import com.associago.assembly.Assembly;
import com.associago.assembly.repository.AssemblyRepository;
import com.associago.assistant.AssistantFixture.Person;
import com.associago.association.Association;
import com.associago.association.AssociationDeadline;
import com.associago.association.AssociationService;
import com.associago.association.repository.AssociationDeadlineRepository;
import com.associago.association.repository.AssociationRepository;
import com.associago.budget.Budget;
import com.associago.budget.BudgetLine;
import com.associago.budget.BudgetLineRepository;
import com.associago.budget.BudgetRepository;
import com.associago.communication.Communication;
import com.associago.communication.CommunicationRepository;
import com.associago.event.Event;
import com.associago.event.repository.EventRepository;
import com.associago.finance.Transaction;
import com.associago.finance.TransactionType;
import com.associago.finance.repository.TransactionRepository;
import com.associago.membership.UserAssociation;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.security.account.AccountRole;
import com.associago.security.account.AccountSessions;
import com.associago.security.account.AppAccountRepository;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import static com.associago.assistant.AssistantFixture.EVERY_READ;
import static com.associago.assistant.AssistantFixture.read;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * ADR-020 §1: what an assistant can read. Every text field of every record is filled with a mark that names it, so a
 * field that starts to leave the computer, today or in a later version, fails here.
 */
class AssistantDataTests extends AssistantTestData {

    private static final Pattern MARK = Pattern.compile("mark_(\\w+)~");
    private static final Set<String> WITHOUT_PEOPLE = Set.of(
            "Association_name", "Association_type", "Association_city", "Association_province",
            "Activity_name", "Activity_category", "Activity_location",
            "Event_name", "Event_type", "Event_status", "Event_location",
            "AssociationDeadline_title", "AssociationDeadline_category", "AssociationDeadline_status",
            "Assembly_title", "Assembly_type", "Assembly_status", "Assembly_location", "Assembly_startTime", "Assembly_endTime",
            "Budget_name", "Budget_status", "BudgetLine_label");
    private static final Set<String> ABOUT_PEOPLE = Set.of(
            "Association_president", "Association_vicePresident", "Association_secretary", "Association_treasurer",
            "Association_email", "Association_phone", "Association_address", "Association_zipCode", "Association_description",
            "Activity_description", "Activity_scheduleDetails", "Activity_cancellationReason",
            "Event_description", "Event_address", "Event_cancellationReason", "AssociationDeadline_description",
            "Assembly_president", "Assembly_secretary", "Assembly_description", "Assembly_notes");
    private static final int YEAR = 2026;

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associations;
    @Autowired private AppAccountRepository accounts;
    @Autowired private AccountSessions sessions;
    @Autowired private PasswordEncoder encoder;
    @Autowired private AssociationRepository associationRows;
    @Autowired private ActivityRepository activities;
    @Autowired private EventRepository events;
    @Autowired private AssociationDeadlineRepository deadlines;
    @Autowired private AssemblyRepository assemblies;
    @Autowired private BudgetRepository budgets;
    @Autowired private BudgetLineRepository budgetLines;
    @Autowired private TransactionRepository transactions;
    @Autowired private UserRepository users;
    @Autowired private UserAssociationRepository memberships;
    @Autowired private CommunicationRepository communications;
    private AssistantFixture app;

    @BeforeEach
    void prepare() {
        app = new AssistantFixture(mockMvc, associations, accounts, sessions, encoder);
    }

    @Test
    void onlyTheDecidedFieldsLeave() throws Exception {
        long id = app.association("Circolo Riservato");
        fill(id);
        Person admin = app.person(id, AccountRole.ADMIN);
        app.settings(admin, true, true);
        List<String> everything = new ArrayList<>(EVERY_READ);
        everything.add("people:read");

        assertThat(marks(app.token(admin, EVERY_READ))).isEqualTo(new TreeSet<>(WITHOUT_PEOPLE));
        Set<String> all = new TreeSet<>(WITHOUT_PEOPLE);
        all.addAll(ABOUT_PEOPLE);
        String withPeople = app.token(admin, everything);
        assertThat(marks(withPeople)).isEqualTo(all);
        // The administrator withdraws the consent: the same token gives the first list again, with no empty keys.
        app.settings(admin, true, false);
        assertThat(marks(withPeople)).isEqualTo(new TreeSet<>(WITHOUT_PEOPLE));
        app.local(withPeople, "/association").andExpect(jsonPath("$.people").doesNotExist());
        app.local(withPeople, "/events").andExpect(jsonPath("$.items[0].people").doesNotExist());
    }

    @Test
    void moneyAndMembersAreTotals() throws Exception {
        long id = app.association("Circolo dei Conti");
        fill(id);
        Person admin = app.person(id, AccountRole.ADMIN);
        app.settings(admin, true, false);
        String token = app.token(admin, EVERY_READ);
        app.local(token, "/finance/summary?year=" + YEAR).andExpect(status().isOk())
                .andExpect(jsonPath("$.income").value("100.10")).andExpect(jsonPath("$.expense").value("30.00"))
                .andExpect(jsonPath("$.result").value("70.10")).andExpect(jsonPath("$.previousIncome").value("0.00"));
        app.local(token, "/finance/budget?year=" + YEAR).andExpect(jsonPath("$.lines[0].budgeted").value("80.00"))
                .andExpect(jsonPath("$.lines[0].actual").value("100.10")).andExpect(jsonPath("$.lines[0].difference").value("20.10"));
        app.local(token, "/finance/budget?year=2019").andExpect(status().isOk()).andExpect(jsonPath("$.lines").isEmpty());
        // Computed for the answer only: the saved budget does not change.
        assertThat(budgetLines.findAll()).allMatch(line -> line.getActualAmount().signum() == 0);
        app.local(token, "/members/stats?year=" + YEAR).andExpect(jsonPath("$.members").value(1))
                .andExpect(jsonPath("$.active").value(1)).andExpect(jsonPath("$.joined").value(2))
                .andExpect(jsonPath("$.left").value(1));
        app.local(token, "/finance/summary?year=last").andExpect(status().isBadRequest());
    }

    @Test
    void listsAreFilteredOrderedAndLimited() throws Exception {
        long id = app.association("Circolo degli Elenchi");
        for (int day = 1; day <= 5; day++) {
            Event event = new Event();
            event.setAssociationId(id);
            event.setName("Giorno " + day);
            event.setStartDatetime(LocalDateTime.of(YEAR, 3, day, 21, 0));
            event.setStatus(day == 5 ? "CANCELLED" : "PUBLISHED");
            events.save(event);
        }
        Person admin = app.person(id, AccountRole.ADMIN);
        app.settings(admin, true, false);
        String token = app.token(admin, EVERY_READ);
        app.local(token, "/events?limit=2").andExpect(jsonPath("$.total").value(5)).andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].name").value("Giorno 5"));
        app.local(token, "/events?from=2026-03-02&to=2026-03-04").andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.items[0].name").value("Giorno 2"));
        app.local(token, "/events?status=cancelled").andExpect(jsonPath("$.total").value(1));
        for (String wrong : List.of("limit=0", "limit=101", "limit=x", "from=tomorrow")) {
            app.local(token, "/events?" + wrong).andExpect(status().isBadRequest());
        }
    }

    @Test
    void whatAnAssistantAddsIsADraft() throws Exception {
        long id = app.association("Circolo delle Bozze");
        Person admin = app.person(id, AccountRole.ADMIN);
        app.settings(admin, true, false);
        String token = app.token(admin, List.of("activities:write", "governance:write"));

        app.local(token, "/events", Map.of("name", " Gita ", "start", "2027-06-01T09:00:00", "end", "2027-06-01T18:00:00",
                "status", "PUBLISHED", "isPublic", true, "associationId", 1)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Gita")).andExpect(jsonPath("$.status").value("DRAFT"));
        assertThat(events.findByAssociationId(id)).singleElement().satisfies(event -> {
            assertThat(event.getStatus()).isEqualTo("DRAFT");
            assertThat(event.getIsPublic()).isFalse();
        });
        app.local(token, "/events", Map.of("name", "Al contrario", "start", "2027-06-02T09:00:00", "end", "2027-06-01T09:00:00"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("assistant.endBeforeStart"));
        app.local(token, "/events", Map.of("name", "Senza data")).andExpect(status().isBadRequest());
        app.local(token, "/events", Map.of("name", "Tipo ignoto", "start", "2027-06-02T09:00:00", "type", "SOCIAL"))
                .andExpect(status().isBadRequest());
        app.local(token, "/deadlines", Map.of("title", "Categoria ignota", "dueDate", "2027-04-30", "category", "tax"))
                .andExpect(status().isBadRequest());

        app.local(token, "/deadlines", Map.of("title", "Bilancio", "dueDate", "2027-04-30", "status", "completed"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("pending"));
        assertThat(deadlines.findByAssociationId(id)).singleElement().satisfies(deadline ->
                assertThat(deadline.getReminderDays()).isEqualTo(30));

        app.local(token, "/communications", Map.of("subject", "Avviso", "text", "Ciao <b>a tutti</b>\nsocie e soci\n\nA presto",
                "status", "SENT")).andExpect(status().isCreated()).andExpect(jsonPath("$.status").value("DRAFT"));
        Communication draft = communications.findAll().stream().filter(row -> id == row.getAssociationId()).findFirst().orElseThrow();
        assertThat(draft.getStatus()).isEqualTo("DRAFT");
        assertThat(draft.getSentAt()).isNull();
        assertThat(draft.getTotalRecipients()).isZero();
        assertThat(draft.getBodyHtml()).isEqualTo("<p>Ciao &lt;b&gt;a tutti&lt;/b&gt;<br>socie e soci</p><p>A presto</p>");
        app.local(token, "/communications", Map.of("subject", "Avviso", "text", "Ciao", "purpose", "SPAM"))
                .andExpect(status().isBadRequest());
        assertThat(events.findByAssociationId(id)).hasSize(1);
    }

    private void fill(long id) throws Exception {
        Association association = mark(associationRows.findById(id).orElseThrow());
        associationRows.save(association);
        Activity activity = mark(new Activity());
        activity.setAssociationId(id);
        activities.save(activity);
        Event event = mark(new Event());
        event.setAssociationId(id);
        event.setStartDatetime(LocalDateTime.of(YEAR, 5, 1, 10, 0));
        events.save(event);
        AssociationDeadline deadline = mark(new AssociationDeadline());
        deadline.setAssociationId(id);
        deadline.setDueDate(LocalDate.of(YEAR, 5, 1));
        deadlines.save(deadline);
        Assembly assembly = mark(new Assembly());
        assembly.setAssociationId(id);
        assembly.setDate(LocalDateTime.of(YEAR, 5, 1, 10, 0));
        assemblies.save(assembly);
        Budget budget = mark(new Budget());
        budget.setAssociationId(id);
        budget.setYear(YEAR);
        Budget saved = budgets.save(budget);
        BudgetLine line = mark(new BudgetLine());
        line.setBudgetId(saved.getId());
        line.setType("INCOME");
        line.setBudgetedAmount(new BigDecimal("80"));
        budgetLines.save(line);
        movement(id, TransactionType.INCOME, "100.10");
        movement(id, TransactionType.EXPENSE, "30");
        member(id, "ACTIVE");
        member(id, "RESIGNED");
    }

    private void movement(long id, TransactionType type, String amount) throws Exception {
        Transaction movement = mark(new Transaction());
        movement.setAssociationId(id);
        movement.setType(type);
        movement.setAmount(new BigDecimal(amount));
        movement.setDate(LocalDate.of(YEAR, 2, 1));
        transactions.save(movement);
    }

    private void member(long id, String status) throws Exception {
        User user = mark(new User());
        user.setEmail(UUID.randomUUID() + "@example.invalid");
        user.setTaxCode("mark_User_taxCode~" + UUID.randomUUID());
        UserAssociation membership = mark(new UserAssociation());
        membership.setUser(users.save(user));
        membership.setAssociation(associationRows.findById(id).orElseThrow());
        membership.setMembershipCardNumber(UUID.randomUUID().toString());
        membership.setStatus(status);
        membership.setJoinDate(LocalDate.of(YEAR, 1, 15));
        memberships.save(membership);
    }

    /** Writes in every text field of the record a mark with its class and name. */
    private static <T> T mark(T row) throws IllegalAccessException {
        for (Field field : row.getClass().getDeclaredFields()) {
            if (field.getType() == String.class && !java.lang.reflect.Modifier.isStatic(field.getModifiers())
                    && !"slug".equals(field.getName())) {
                field.setAccessible(true);
                field.set(row, "mark_" + row.getClass().getSimpleName() + "_" + field.getName() + "~");
            }
        }
        return row;
    }

    private Set<String> marks(String token) throws Exception {
        Set<String> found = new TreeSet<>();
        for (String path : List.of("/session", "/association", "/activities", "/events", "/deadlines", "/assemblies",
                "/finance/summary?year=" + YEAR, "/finance/budget?year=" + YEAR, "/members/stats?year=" + YEAR)) {
            JsonNode body = read(app.local(token, path).andExpect(status().isOk()));
            Matcher matcher = MARK.matcher(body.toString());
            while (matcher.find()) {
                found.add(matcher.group(1));
            }
        }
        return found;
    }
}
