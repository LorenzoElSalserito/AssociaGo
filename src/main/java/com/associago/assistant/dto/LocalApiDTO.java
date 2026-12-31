package com.associago.assistant.dto;

import com.associago.assistant.AssistantScope;
import com.fasterxml.jackson.annotation.JsonInclude;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Set;
import org.springframework.format.annotation.DateTimeFormat;

/**
 * Everything the local API gives to an AI assistant or takes from it, in one place to review (ADR-020 §1). Amounts
 * are decimal text. The {@code People} part holds names, contacts and free texts: it is absent, not empty, unless
 * the caller may read them. Tax codes, certificates, people's records, single movements and paths have no field here.
 */
public final class LocalApiDTO {

    private LocalApiDTO() {
    }

    /** The kinds the event form offers: any other word would reach the list of events as a code. */
    private static final String EVENT_TYPES = "MEETING|PARTY|FUNDRAISER|CONGRESS|CONFERENCE|OTHER";
    /** The categories the deadline form offers. */
    private static final String DEADLINE_CATEGORIES = "fiscal|legal|governance|insurance|other";

    /** Rows between two dates, both optional: oldest first when {@code from} is given, otherwise newest first. */
    public record Query(@DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
                        String status, @Min(1) @Max(100) Integer limit) {
    }

    /** The first rows of a list and how many there are in all. */
    public record Rows<T>(List<T> items, int total) {
    }

    public record Session(String association, String role, Set<AssistantScope> scopes) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AssociationSummary(String name, String type, String city, String province, LocalDate foundedOn,
                                     AssociationPeople people) {
    }

    public record AssociationPeople(String president, String vicePresident, String secretary, String treasurer,
                                    String email, String phone, String address, String zipCode, String description) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record ActivityRow(long id, String name, String category, boolean active, LocalDate startDate, LocalDate endDate,
                              LocalTime startTime, LocalTime endTime, String location, Integer maxParticipants, String cost,
                              LocalDate cancelledOn, ActivityPeople people) {
    }

    public record ActivityPeople(String description, String schedule, String cancellationReason) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record EventRow(long id, String name, String type, String status, LocalDateTime start, LocalDateTime end,
                           String location, Integer maxParticipants, String costMember, String costNonMember,
                           EventPeople people) {
    }

    public record EventPeople(String description, String address, String cancellationReason) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record DeadlineRow(long id, String title, String category, String status, LocalDate dueDate, Integer reminderDays,
                              boolean recurring, DeadlinePeople people) {
    }

    public record DeadlinePeople(String description) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record AssemblyRow(long id, String title, String type, String status, LocalDate date, String startTime,
                              String endTime, String location, Double firstCallQuorum, Double secondCallQuorum,
                              boolean quorumReached, AssemblyPeople people) {
    }

    public record AssemblyPeople(String president, String secretary, String description, String notes) {
    }

    /** Totals of a calendar year and of the one before it. */
    public record FinanceSummary(int year, String income, String expense, String result, String previousIncome,
                                 String previousExpense, String previousResult) {
    }

    /** The budget of a year against the recorded movements; no lines when the year has no budget. */
    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record BudgetComparison(int year, String name, String status, List<BudgetRow> lines) {
    }

    public record BudgetRow(String label, String type, String budgeted, String actual, String difference) {
    }

    /** Counts only; those who left are one number, because divided they could point to a person. */
    public record MembershipStats(int year, long members, long active, long joined, long left) {
    }

    public record NewEvent(@NotBlank @Size(max = 200) String name, @NotNull LocalDateTime start, LocalDateTime end,
                           @Size(max = 255) String location,
                           @Pattern(regexp = EVENT_TYPES) String type, @Size(max = 10_000) String description,
                           @Min(1) Integer maxParticipants) {
    }

    public record NewDeadline(@NotBlank @Size(max = 200) String title, @NotNull LocalDate dueDate,
                              @Pattern(regexp = DEADLINE_CATEGORIES) String category, @Size(max = 10_000) String description,
                              @Min(0) @Max(365) Integer reminderDays) {
    }

    public record NewDraft(@NotBlank @Size(max = 200) String subject, @NotBlank @Size(max = 50_000) String text, String purpose) {
    }

    /** What was created: the person opens it in the app to check it. */
    public record Created(long id, String title, String status) {
    }
}
