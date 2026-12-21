package com.associago.report;

import com.associago.activity.Activity;
import com.associago.activity.ActivityService;
import com.associago.assembly.Assembly;
import com.associago.assembly.AssemblyService;
import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.event.Event;
import com.associago.event.EventService;
import com.associago.finance.FinancialService;
import com.associago.finance.Transaction;
import com.associago.member.Member;
import com.associago.member.MemberService;
import com.associago.membership.repository.UserAssociationRepository;
import com.associago.document.DocumentExportService;
import com.associago.shared.SignatureResolver;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.tenant.AssociationScope;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.Callable;

@RestController
@RequestMapping("/api/v1/reports")
public class ReportController {

    private final ReportService reportService;
    private final MemberService memberService;
    private final FinancialService financialService;
    private final AssemblyService assemblyService;
    private final AssociationService associationService;
    private final ActivityService activityService;
    private final EventService eventService;
    private final UserAssociationRepository userAssociationRepository;
    private final SignatureResolver signatureResolver;
    private final DocumentExportService exports;
    private final AssociationScope scope;

    public ReportController(ReportService reportService, MemberService memberService,
                            FinancialService financialService, AssemblyService assemblyService,
                            AssociationService associationService, ActivityService activityService,
                            EventService eventService, UserAssociationRepository userAssociationRepository,
                            SignatureResolver signatureResolver, DocumentExportService exports, AssociationScope scope) {
        this.reportService = reportService;
        this.memberService = memberService;
        this.financialService = financialService;
        this.assemblyService = assemblyService;
        this.associationService = associationService;
        this.activityService = activityService;
        this.eventService = eventService;
        this.userAssociationRepository = userAssociationRepository;
        this.signatureResolver = signatureResolver;
        this.exports = exports;
        this.scope = scope;
    }

    private Association getAssociation(Long associationId) {
        return associationService.findById(associationId).orElse(new Association());
    }

    /** A record of another association is not found here (no data crosses associations). */
    private static <T> T ours(T record, Long recordAssociationId, Long associationId) {
        if (!Objects.equals(recordAssociationId, associationId)) {
            throw new LocalizedException("error.notFound");
        }
        return record;
    }

    private ResponseEntity<byte[]> pdf(Long associationId, String type, Object detail, Locale locale,
                                       Callable<byte[]> rendering) throws Exception {
        return DocumentExportService.response(exports.export(associationId, type, detail == null ? null : detail.toString(),
                locale, MediaType.APPLICATION_PDF, rendering));
    }

    @GetMapping("/members/{id}/card")
    public ResponseEntity<byte[]> getMembershipCard(@PathVariable Long id, Locale locale) throws Exception {
        // id is the membership id (ADR-015); a membership of another association answers 404.
        Long associationId = scope.required();
        Member member = memberService.getByMembership(id)
                .filter(m -> userAssociationRepository.findById(id).map(ua -> ua.getAssociation() != null
                        && Objects.equals(ua.getAssociation().getId(), associationId)).orElse(false))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        Association association = getAssociation(associationId);
        return pdf(associationId, "MEMBERSHIP_CARD", fullName(member), locale,
                () -> reportService.generateMembershipCard(member, association, locale));
    }

    @GetMapping("/finance/transactions/{id}/receipt")
    public ResponseEntity<byte[]> getTransactionReceipt(@PathVariable Long id, Locale locale) throws Exception {
        Long associationId = scope.required();
        Transaction transaction = financialService.getTransactionById(id)
                .map(t -> ours(t, t.getAssociationId(), associationId))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        Member member = transaction.getUserId() == null ? null : memberService.getPerson(transaction.getUserId()).orElse(null);
        Association association = getAssociation(associationId);
        return pdf(associationId, "RECEIPT", id, locale,
                () -> reportService.generateTransactionReceipt(transaction, member, association, locale));
    }

    @GetMapping("/finance/year/{year}")
    public ResponseEntity<byte[]> getFinancialReport(@PathVariable int year, Locale locale) throws Exception {
        Long associationId = scope.required();
        Map<String, BigDecimal> summary = financialService.getYearOverYearComparison(associationId, year);
        List<Transaction> transactions = financialService.getTransactions(associationId,
                java.time.LocalDate.of(year, 1, 1), java.time.LocalDate.of(year, 12, 31));
        Association association = getAssociation(associationId);
        return pdf(associationId, "FINANCIAL_REPORT", year, locale,
                () -> reportService.generateFinancialReport(year, summary, transactions, association, locale));
    }

    @GetMapping("/finance/comparison")
    public ResponseEntity<byte[]> getComparisonReport(@RequestParam int year1, @RequestParam int year2, Locale locale) throws Exception {
        Long associationId = scope.required();
        Map<String, BigDecimal> summary = financialService.getCustomComparison(associationId, year1, year2);
        Association association = getAssociation(associationId);
        return pdf(associationId, "COMPARISON", year1 + "-" + year2, locale,
                () -> reportService.generateComparisonReport(year1, year2, summary, association, locale));
    }

    @GetMapping("/members/list")
    public ResponseEntity<byte[]> getMemberList(Locale locale) throws Exception {
        Long associationId = scope.required();
        List<Member> members = memberService.getMembers(associationId);
        Association association = getAssociation(associationId);
        return pdf(associationId, "MEMBER_LIST", null, locale,
                () -> reportService.generateMemberList(members, association, locale));
    }

    @GetMapping("/events/{id}/report")
    public ResponseEntity<byte[]> getEventReport(@PathVariable Long id, Locale locale) throws Exception {
        Long associationId = scope.required();
        Event event = eventService.getEventById(id).map(e -> ours(e, e.getAssociationId(), associationId))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        int participantCount = eventService.getParticipants(id).size();
        Association association = getAssociation(associationId);
        return pdf(associationId, "EVENT_REPORT", event.getName(), locale,
                () -> reportService.generateEventReport(event, participantCount, association, locale));
    }

    @GetMapping("/activities/{id}/report")
    public ResponseEntity<byte[]> getActivityReport(@PathVariable Long id, Locale locale) throws Exception {
        Long associationId = scope.required();
        Activity activity = activityService.findById(id).map(a -> ours(a, a.getAssociationId(), associationId))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        int participantCount = activityService.findParticipantsByActivityId(id).size();
        Association association = getAssociation(associationId);
        return pdf(associationId, "ACTIVITY_REPORT", activity.getName(), locale,
                () -> reportService.generateActivityReport(activity, participantCount, association, locale));
    }

    @GetMapping("/assemblies/{id}/minutes")
    public ResponseEntity<byte[]> getAssemblyMinutes(@PathVariable Long id, Locale locale) throws Exception {
        Long associationId = scope.required();
        Assembly assembly = assemblyService.getAssemblyById(id).map(a -> ours(a, a.getAssociationId(), associationId))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        var participants = assemblyService.getParticipants(id);
        var motions = assemblyService.getMotions(id);
        Association association = getAssociation(associationId);
        var signers = signatureResolver.resolveSigners(associationId, List.of("president", "secretary"));
        return pdf(associationId, "MINUTES", assembly.getTitle(), locale,
                () -> reportService.generateAssemblyMinutes(assembly, participants, memberNames(participants), motions,
                        signers, association, locale));
    }

    private static String fullName(Member member) {
        return (Objects.toString(member.getLastName(), "") + " " + Objects.toString(member.getFirstName(), "")).trim();
    }

    /** Display names of participants and proxy holders, keyed by user_associations id. */
    private Map<Long, String> memberNames(List<com.associago.assembly.AssemblyParticipant> participants) {
        Set<Long> ids = new HashSet<>();
        for (var p : participants) {
            if (p.getUserAssociationId() != null) {
                ids.add(p.getUserAssociationId());
            }
            if (p.getProxyReceiverId() != null) {
                ids.add(p.getProxyReceiverId());
            }
        }
        Map<Long, String> names = new HashMap<>();
        userAssociationRepository.findAllById(ids).forEach(ua -> {
            var user = ua.getUser();
            if (user != null) {
                names.put(ua.getId(), (Objects.requireNonNullElse(user.getFirstName(), "") + " "
                        + Objects.requireNonNullElse(user.getLastName(), "")).trim());
            }
        });
        return names;
    }
}
