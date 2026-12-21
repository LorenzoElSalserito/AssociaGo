package com.associago.report;

import com.associago.activity.Activity;
import com.associago.activity.ActivityParticipant;
import com.associago.activity.ActivityService;
import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.attendance.AttendanceRecord;
import com.associago.attendance.AttendanceSession;
import com.associago.attendance.AttendanceService;
import com.associago.finance.FinancialService;
import com.associago.finance.Transaction;
import com.associago.finance.TransactionType;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;
import com.associago.shared.xlsx.XlsxReport;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** Spreadsheet copies of the finance and activity reports (TRD-FIN-011, TRD-ACT-005), always within one association. */
@Service
public class SpreadsheetExportService {

    private final FinancialService financialService;
    private final ActivityService activityService;
    private final AttendanceService attendanceService;
    private final AssociationService associationService;
    private final UserRepository users;
    private final Messages messages;

    public SpreadsheetExportService(FinancialService financialService, ActivityService activityService,
                                    AttendanceService attendanceService, AssociationService associationService,
                                    UserRepository users, Messages messages) {
        this.financialService = financialService;
        this.activityService = activityService;
        this.attendanceService = attendanceService;
        this.associationService = associationService;
        this.users = users;
        this.messages = messages;
    }

    /** The year's movements, oldest first, and the totals they add up to. */
    public byte[] financeYear(Long associationId, int year, Locale locale) throws IOException {
        Association association = association(associationId);
        List<Transaction> movements = financialService.getTransactions(associationId,
                        LocalDate.of(year, 1, 1), LocalDate.of(year, 12, 31)).stream()
                .filter(t -> associationId.equals(t.getAssociationId()))
                .sorted(Comparator.comparing(Transaction::getDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Transaction::getId, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        BigDecimal income = BigDecimal.ZERO;
        BigDecimal expense = BigDecimal.ZERO;
        List<List<Object>> rows = new ArrayList<>();
        for (Transaction t : movements) {
            BigDecimal amount = Objects.requireNonNullElse(t.getAmount(), BigDecimal.ZERO);
            if (t.getType() == TransactionType.INCOME) {
                income = income.add(amount);
            } else if (t.getType() == TransactionType.EXPENSE) {
                expense = expense.add(amount);
            }
            rows.add(Arrays.asList(t.getDate(), t.getDescription(), t.getCategory(),
                    t.getType() == null ? null : messages.label(locale, "enum.transactionType", t.getType().name()),
                    amount, t.getPaymentMethod(), t.getReferenceId()));
        }
        List<List<Object>> totals = List.of(
                List.of(text(locale, "financial.totalIncome"), income),
                List.of(text(locale, "financial.totalExpenses"), expense),
                List.of(text(locale, "financial.net"), income.subtract(expense)));
        return new XlsxReport(messages, locale)
                .sheet(text(locale, "financial.transactions"), headers(locale, "label.date", "label.description",
                        "label.category", "label.type", "label.amount", "label.paymentMethod", "label.reference"), rows)
                .sheet(text(locale, "xlsx.summarySheet"), headers(locale, "label.description", "label.amount"), totals)
                .finish(messages.get(locale, "financial.title", String.valueOf(year)), association);
    }

    /** Who takes part in the activity and the attendance of every session. */
    public byte[] activity(Long associationId, Long activityId, Locale locale) throws IOException {
        Activity activity = activityService.findById(activityId)
                .filter(a -> associationId.equals(a.getAssociationId()))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        Association association = association(associationId);

        List<List<Object>> participants = new ArrayList<>();
        for (ActivityParticipant p : activityService.findParticipantsByActivityId(activityId)) {
            User user = p.getUser();
            participants.add(Arrays.asList(user == null ? null : user.getLastName(), user == null ? null : user.getFirstName(),
                    user == null ? null : user.getTaxCode(), p.getRegistrationDate(), p.getAmountDue(), p.getAmountPaid(),
                    text(locale, p.isPaid() ? "xlsx.yes" : "xlsx.no"),
                    text(locale, p.isActive() ? "xlsx.participantActive" : "xlsx.participantCancelled")));
        }

        List<AttendanceSession> sessions = attendanceService.getSessionsByActivity(activityId).stream()
                .sorted(Comparator.comparing(AttendanceSession::getDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(AttendanceSession::getStartTime, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
        Map<AttendanceSession, List<AttendanceRecord>> records = new HashMap<>();
        Set<Long> people = new HashSet<>();
        for (AttendanceSession session : sessions) {
            List<AttendanceRecord> list = attendanceService.getRecordsBySession(session.getId());
            records.put(session, list);
            list.stream().map(AttendanceRecord::getUserId).filter(Objects::nonNull).forEach(people::add);
        }
        Map<Long, User> names = new HashMap<>();
        users.findAllById(people).forEach(u -> names.put(u.getId(), u));
        List<List<Object>> attendance = new ArrayList<>();
        for (AttendanceSession session : sessions) {
            for (AttendanceRecord record : records.get(session)) {
                User user = record.getUserId() == null ? null : names.get(record.getUserId());
                // A record older than the single person registry that no person was matched to keeps its old number, as on screen.
                Object lastName = user != null ? user.getLastName() : record.getMemberId() == null ? null : "#" + record.getMemberId();
                attendance.add(Arrays.asList(session.getDate(), session.getStartTime(), session.getEndTime(),
                        lastName, user == null ? null : user.getFirstName(),
                        messages.label(locale, "enum.attendanceStatus", record.getStatus()), record.getCheckInTime(),
                        record.getNotes()));
            }
        }

        return new XlsxReport(messages, locale)
                .sheet(text(locale, "xlsx.participantsSheet"), headers(locale, "label.lastName", "label.firstName",
                        "label.fiscalCode", "label.registrationDate", "label.amountDue", "label.amountPaid", "label.paid",
                        "label.status"), participants)
                .sheet(text(locale, "xlsx.attendanceSheet"), headers(locale, "label.date", "label.start", "label.end",
                        "label.lastName", "label.firstName", "label.status", "label.checkIn", "label.notes"), attendance)
                .finish(messages.get(locale, "xlsx.activityTitle", activity.getName()), association);
    }

    private Association association(Long associationId) {
        return associationService.findById(associationId).orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    private String text(Locale locale, String code) {
        return messages.get(locale, code);
    }

    private List<String> headers(Locale locale, String... codes) {
        return Arrays.stream(codes).map(code -> text(locale, code)).toList();
    }
}
