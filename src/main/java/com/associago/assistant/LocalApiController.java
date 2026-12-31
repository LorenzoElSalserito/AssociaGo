package com.associago.assistant;

import com.associago.assistant.dto.LocalApiDTO;
import jakarta.validation.Valid;
import java.time.Year;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/**
 * The local API of the AI assistants (ADR-020), called by the app's own MCP server. {@code LocalApiFilter} checks the
 * token and leaves the caller; {@link AssistantToolInterceptor} checks the scope and writes the activity log.
 */
@RestController
@RequestMapping(LocalApiController.PATH)
public class LocalApiController {

    public static final String PATH = "/api/local/v1";
    private static final String CALLER = AssistantCaller.ATTRIBUTE;

    private final AssistantReads reads;
    private final AssistantWrites writes;

    public LocalApiController(AssistantReads reads, AssistantWrites writes) {
        this.reads = reads;
        this.writes = writes;
    }

    /** What this token can do now: the server offers only the tools that work. */
    @GetMapping("/session")
    public LocalApiDTO.Session session(@RequestAttribute(CALLER) AssistantCaller caller) {
        return reads.session(caller);
    }

    @GetMapping("/association")
    @AssistantTool(value = "get_association_summary", scope = AssistantScope.ASSOCIATION_READ)
    public LocalApiDTO.AssociationSummary association(@RequestAttribute(CALLER) AssistantCaller caller) {
        return reads.summary(caller);
    }

    @GetMapping("/activities")
    @AssistantTool(value = "list_activities", scope = AssistantScope.ACTIVITIES_READ)
    public LocalApiDTO.Rows<LocalApiDTO.ActivityRow> activities(@RequestAttribute(CALLER) AssistantCaller caller,
                                                               @Valid LocalApiDTO.Query query) {
        return reads.activities(caller, query);
    }

    @GetMapping("/events")
    @AssistantTool(value = "list_events", scope = AssistantScope.ACTIVITIES_READ)
    public LocalApiDTO.Rows<LocalApiDTO.EventRow> events(@RequestAttribute(CALLER) AssistantCaller caller,
                                                        @Valid LocalApiDTO.Query query) {
        return reads.events(caller, query);
    }

    @GetMapping("/deadlines")
    @AssistantTool(value = "list_deadlines", scope = AssistantScope.GOVERNANCE_READ)
    public LocalApiDTO.Rows<LocalApiDTO.DeadlineRow> deadlines(@RequestAttribute(CALLER) AssistantCaller caller,
                                                              @Valid LocalApiDTO.Query query) {
        return reads.deadlines(caller, query);
    }

    @GetMapping("/assemblies")
    @AssistantTool(value = "list_assemblies", scope = AssistantScope.GOVERNANCE_READ)
    public LocalApiDTO.Rows<LocalApiDTO.AssemblyRow> assemblies(@RequestAttribute(CALLER) AssistantCaller caller,
                                                               @Valid LocalApiDTO.Query query) {
        return reads.assemblies(caller, query);
    }

    @GetMapping("/finance/summary")
    @AssistantTool(value = "get_financial_summary", scope = AssistantScope.FINANCE_READ)
    public LocalApiDTO.FinanceSummary finance(@RequestAttribute(CALLER) AssistantCaller caller,
                                              @RequestParam(required = false) Year year) {
        return reads.finance(caller, valueOf(year));
    }

    @GetMapping("/finance/budget")
    @AssistantTool(value = "get_budget_comparison", scope = AssistantScope.FINANCE_READ)
    public LocalApiDTO.BudgetComparison budget(@RequestAttribute(CALLER) AssistantCaller caller,
                                               @RequestParam(required = false) Year year) {
        return reads.budget(caller, valueOf(year));
    }

    @GetMapping("/members/stats")
    @AssistantTool(value = "get_membership_stats", scope = AssistantScope.MEMBERS_READ)
    public LocalApiDTO.MembershipStats members(@RequestAttribute(CALLER) AssistantCaller caller,
                                               @RequestParam(required = false) Year year) {
        return reads.members(caller, valueOf(year));
    }

    @PostMapping("/events")
    @ResponseStatus(HttpStatus.CREATED)
    @AssistantTool(value = "create_event", scope = AssistantScope.ACTIVITIES_WRITE)
    public LocalApiDTO.Created createEvent(@RequestAttribute(CALLER) AssistantCaller caller,
                                           @Valid @RequestBody LocalApiDTO.NewEvent dto) {
        return writes.event(caller, dto);
    }

    @PostMapping("/deadlines")
    @ResponseStatus(HttpStatus.CREATED)
    @AssistantTool(value = "create_deadline", scope = AssistantScope.GOVERNANCE_WRITE)
    public LocalApiDTO.Created createDeadline(@RequestAttribute(CALLER) AssistantCaller caller,
                                              @Valid @RequestBody LocalApiDTO.NewDeadline dto) {
        return writes.deadline(caller, dto);
    }

    @PostMapping("/communications")
    @ResponseStatus(HttpStatus.CREATED)
    @AssistantTool(value = "draft_communication", scope = AssistantScope.GOVERNANCE_WRITE)
    public LocalApiDTO.Created draft(@RequestAttribute(CALLER) AssistantCaller caller,
                                     @Valid @RequestBody LocalApiDTO.NewDraft dto) {
        return writes.draft(caller, dto);
    }

    private static int valueOf(Year year) {
        return (year == null ? Year.now() : year).getValue();
    }
}
