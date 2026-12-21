package com.associago.report;

import com.associago.activity.Activity;
import com.associago.activity.ActivityParticipant;
import com.associago.activity.ActivityService;
import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.attendance.AttendanceRecord;
import com.associago.attendance.AttendanceService;
import com.associago.attendance.AttendanceSession;
import com.associago.finance.FinancialService;
import com.associago.finance.Transaction;
import com.associago.finance.TransactionType;
import com.associago.membership.register.MembershipRegisterExporter;
import com.associago.membership.register.RegisterLine;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;
import com.associago.user.User;
import com.associago.user.repository.UserRepository;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import org.dhatim.fastexcel.reader.Cell;
import org.dhatim.fastexcel.reader.CellType;
import org.dhatim.fastexcel.reader.ReadableWorkbook;
import org.dhatim.fastexcel.reader.Row;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** TRD-PDF-011, FIN-011, ACT-005: spreadsheet exports with typed cells, a notice sheet, and one association only. */
class SpreadsheetExportTests {

    private static final Locale IT = Locale.ITALIAN;

    private final Messages messages = Messages.standalone();
    private final FinancialService finance = mock(FinancialService.class);
    private final ActivityService activities = mock(ActivityService.class);
    private final AttendanceService attendance = mock(AttendanceService.class);
    private final AssociationService associations = mock(AssociationService.class);
    private final UserRepository users = mock(UserRepository.class);
    private SpreadsheetExportService exports;

    @BeforeEach
    void setUp() {
        exports = new SpreadsheetExportService(finance, activities, attendance, associations, users, messages);
        Association association = new Association();
        association.setId(1L);
        association.setName("Circolo Aurora");
        when(associations.findById(1L)).thenReturn(Optional.of(association));
    }

    @Test
    void theYearOfMovementsHasDateAndAmountCellsTotalsAndTheNotice() throws Exception {
        when(finance.getTransactions(1L, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 12, 31))).thenReturn(List.of(
                movement(2L, 1L, LocalDate.of(2026, 5, 2), "40.00", TransactionType.EXPENSE, "=SUM(A1)"),
                movement(1L, 1L, LocalDate.of(2026, 3, 15), "100.50", TransactionType.INCOME, "Quote"),
                movement(3L, 9L, LocalDate.of(2026, 4, 1), "999.00", TransactionType.INCOME, "Other association")));

        Map<String, List<Row>> sheets = read(exports.financeYear(1L, 2026, IT));

        assertThat(sheets.keySet()).containsExactly("Movimenti", "Riepilogo", "Avvertenza");
        List<Row> movements = sheets.get("Movimenti");
        assertThat(movements.get(0).getCellText(0)).isEqualTo("Data");
        assertThat(movements).hasSize(3);
        Cell date = movements.get(1).getCell(0);
        assertThat(date.getType()).isEqualTo(CellType.NUMBER);
        assertThat(date.asDate().toLocalDate()).isEqualTo(LocalDate.of(2026, 3, 15));
        assertThat(movements.get(1).getCell(4).asNumber()).isEqualByComparingTo("100.50");
        assertThat(movements.get(1).getCellText(3)).isEqualTo("Entrata");
        // Text is stored as text: a description that looks like a formula is never a formula.
        assertThat(movements.get(2).getCell(1).getType()).isEqualTo(CellType.STRING);
        assertThat(movements.get(2).getCell(1).getFormula()).isNull();

        List<Row> totals = sheets.get("Riepilogo");
        assertThat(totals.get(3).getCellText(0)).isEqualTo("Saldo netto");
        assertThat(totals.get(3).getCell(1).asNumber()).isEqualByComparingTo("60.50");

        String notice = text(sheets.get("Avvertenza"));
        assertThat(notice).contains("Rendiconto finanziario 2026", "Circolo Aurora",
                messages.get(IT, "pdf.disclaimer"));
    }

    @Test
    void anActivityOfAnotherAssociationIsNotFound() {
        Activity elsewhere = new Activity();
        elsewhere.setId(5L);
        elsewhere.setAssociationId(9L);
        when(activities.findById(5L)).thenReturn(Optional.of(elsewhere));

        assertThatThrownBy(() -> exports.activity(1L, 5L, IT))
                .isInstanceOf(LocalizedException.class).hasMessageContaining("error.notFound");
        verify(activities, never()).findParticipantsByActivityId(any());
    }

    @Test
    void anActivityListsParticipantsAndAttendanceInTheLanguageOfTheRequest() throws Exception {
        Activity yoga = new Activity();
        yoga.setId(5L);
        yoga.setAssociationId(1L);
        yoga.setName("Yoga");
        when(activities.findById(5L)).thenReturn(Optional.of(yoga));
        User anna = person(7L, "Anna", "Bianchi");
        ActivityParticipant enrolled = new ActivityParticipant();
        enrolled.setUser(anna);
        enrolled.setRegistrationDate(LocalDate.of(2026, 9, 1));
        enrolled.setAmountPaid(new BigDecimal("30.00"));
        enrolled.setPaid(true);
        when(activities.findParticipantsByActivityId(5L)).thenReturn(List.of(enrolled));
        AttendanceSession session = new AttendanceSession();
        session.setId(11L);
        session.setActivityId(5L);
        session.setDate(LocalDate.of(2026, 9, 8));
        session.setStartTime(LocalTime.of(18, 30));
        when(attendance.getSessionsByActivity(5L)).thenReturn(List.of(session));
        AttendanceRecord present = new AttendanceRecord();
        present.setUserId(7L);
        present.setStatus("EXCUSED");
        AttendanceRecord legacy = new AttendanceRecord();
        ReflectionTestUtils.setField(legacy, "memberId", 42L);
        legacy.setStatus("PRESENT");
        when(attendance.getRecordsBySession(11L)).thenReturn(List.of(present, legacy));
        when(users.findAllById(eq(java.util.Set.of(7L)))).thenReturn(List.of(anna));

        Map<String, List<Row>> sheets = read(exports.activity(1L, 5L, Locale.ENGLISH));

        assertThat(sheets.keySet()).containsExactly("Participants", "Attendance", "Notice");
        Row participant = sheets.get("Participants").get(1);
        assertThat(participant.getCellText(0)).isEqualTo("Bianchi");
        assertThat(participant.getCell(5).asNumber()).isEqualByComparingTo("30.00");
        assertThat(participant.getCellText(6)).isEqualTo("Yes");
        assertThat(participant.getCellText(7)).isEqualTo("Enrolment active");
        List<Row> rows = sheets.get("Attendance");
        assertThat(rows.get(1).getCellText(1)).isEqualTo("18:30");
        assertThat(rows.get(1).getCellText(5)).isEqualTo("Excused absence");
        // A record older than the single person registry keeps its old number: it is never matched to someone else.
        assertThat(rows.get(2).getCellText(3)).isEqualTo("#42");
        assertThat(text(sheets.get("Notice"))).contains("Activity register: Yoga");
    }

    @Test
    void theMembersRegisterSpreadsheetFollowsTheRegisterOrder() throws Exception {
        MembershipRegisterExporter exporter = new MembershipRegisterExporter(mock(ReportService.class), messages);
        Association association = new Association();
        association.setName("Circolo Aurora");
        List<RegisterLine> lines = List.of(
                new RegisterLine(1, 10L, 7L, "Bianchi", "Anna", "BNCNNA80A41H501U", LocalDate.of(1980, 1, 1), "T-1",
                        LocalDate.of(2025, 1, 10), null, null, "ACTIVE", false),
                new RegisterLine(2, 11L, 8L, "Rossi", "Luca", null, null, null,
                        LocalDate.of(2025, 2, 3), LocalDate.of(2026, 1, 31), "Dimissioni", "RESIGNED", false));

        Map<String, List<Row>> sheets = read(exporter.xlsx(lines, association, 2026, IT));

        assertThat(sheets.keySet()).containsExactly("Libro soci", "Avvertenza");
        List<Row> rows = sheets.get("Libro soci");
        assertThat(rows).hasSize(3);
        assertThat(rows.get(1).getCell(0).asNumber()).isEqualByComparingTo("1");
        assertThat(rows.get(2).getCell(7).asDate().toLocalDate()).isEqualTo(LocalDate.of(2026, 1, 31));
        assertThat(rows.get(2).getCellText(8)).isEqualTo("Dimesso");
        assertThat(text(sheets.get("Avvertenza"))).contains("Libro soci - anno 2026");
    }

    private static Transaction movement(Long id, Long associationId, LocalDate date, String amount, TransactionType type,
                                        String description) {
        Transaction t = new Transaction();
        t.setId(id);
        t.setAssociationId(associationId);
        t.setDate(date);
        t.setAmount(new BigDecimal(amount));
        t.setType(type);
        t.setDescription(description);
        return t;
    }

    private static User person(Long id, String firstName, String lastName) {
        User user = new User();
        user.setId(id);
        user.setFirstName(firstName);
        user.setLastName(lastName);
        return user;
    }

    /** Every sheet of the file, by name, in file order. */
    private static Map<String, List<Row>> read(byte[] file) throws Exception {
        assertThat(file).startsWith((byte) 0x50, (byte) 0x4B);
        Map<String, List<Row>> sheets = new LinkedHashMap<>();
        try (ReadableWorkbook workbook = new ReadableWorkbook(new ByteArrayInputStream(file))) {
            for (var sheet : workbook.getSheets().toList()) {
                sheets.put(sheet.getName(), sheet.read());
            }
        }
        return sheets;
    }

    private static String text(List<Row> rows) {
        StringBuilder all = new StringBuilder();
        for (Row row : rows) {
            row.forEach(cell -> all.append(cell == null ? "" : cell.getText()).append('\n'));
        }
        return all.toString();
    }
}
