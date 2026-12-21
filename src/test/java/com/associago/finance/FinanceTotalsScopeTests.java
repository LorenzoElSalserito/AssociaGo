package com.associago.finance;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.finance.fiscal.FiscalService;
import com.associago.finance.fiscal.FiscalYearClosure;
import com.associago.finance.repository.TransactionRepository;
import com.associago.shared.tenant.AssociationScope;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import java.io.File;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** S-05 / S-12: income and expense totals count only one association, rounded to cents. */
@SpringBootTest
@AutoConfigureMockMvc
class FinanceTotalsScopeTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    private static final int YEAR = 2031;

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associationService;
    @Autowired private TransactionRepository transactionRepository;
    @Autowired private FinancialService financialService;
    @Autowired private FiscalService fiscalService;

    private Long mine;
    private Long other;

    @BeforeEach
    void setUp() {
        mine = association("Totali miei");
        other = association("Totali altrui");
        // Ten amounts of 0.10: a floating-point sum gives 0.9999999999999999.
        for (int i = 0; i < 10; i++) {
            income(mine, "0.10");
        }
        income(other, "500.00");
    }

    @Test
    void comparisonAndClosureCountOnlyTheirAssociation() {
        Map<String, BigDecimal> comparison = financialService.getCustomComparison(mine, YEAR, YEAR - 1);
        assertThat(comparison.get("incomeYear1")).isEqualByComparingTo("1.00").hasScaleOf(2);
        assertThat(comparison.get("incomeYear2")).isEqualByComparingTo("0.00");

        FiscalYearClosure closure = fiscalService.closeFiscalYear(mine, YEAR, null);
        assertThat(closure.getTotalIncome()).isEqualByComparingTo("1.00");
    }

    @Test
    void generalStatsNeedTheAssociationAndCountOnlyIt() throws Exception {
        mockMvc.perform(get("/api/v1/stats/general")).andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/v1/finance/yoy-comparison").param("year", String.valueOf(YEAR))
                        .header(AssociationScope.HEADER, other))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.incomeCurrent").value(500.0));
    }

    @Test
    void amountsReadBackToTheCentFromSqlite() {
        // B-20 / ADR-019: SQLite keeps fractional DECIMAL values as REAL; every amount must still read
        // back as the cents written, also near the top of the range the app handles.
        String[] amounts = {"0.10", "0.20", "0.30", "19.99", "1234567.89", "99999999999.99"};
        java.util.List<Long> ids = new java.util.ArrayList<>();
        for (String amount : amounts) {
            ids.add(income(mine, amount).getId());
        }
        for (int i = 0; i < amounts.length; i++) {
            BigDecimal read = transactionRepository.findById(ids.get(i)).orElseThrow().getAmount();
            assertThat(read.setScale(2, java.math.RoundingMode.HALF_UP)).isEqualByComparingTo(amounts[i]);
            assertThat(read.subtract(new BigDecimal(amounts[i])).abs()).isLessThan(new BigDecimal("0.000001"));
        }
        // The SQL total (1.00 from setUp plus the amounts above) is exact once rounded to cents.
        assertThat(transactionRepository.sumAmount(mine, TransactionType.INCOME, LocalDate.of(YEAR, 1, 1), LocalDate.of(YEAR, 12, 31)))
                .isEqualByComparingTo("100001234589.47").hasScaleOf(2);
    }

    private Transaction income(Long associationId, String amount) {
        Transaction tx = new Transaction();
        tx.setAssociationId(associationId);
        tx.setDate(LocalDate.of(YEAR, 3, 1));
        tx.setAmount(new BigDecimal(amount));
        tx.setType(TransactionType.INCOME);
        tx.setDescription("Quota");
        return transactionRepository.save(tx);
    }

    private Long association(String name) {
        Association a = new Association();
        String slug = "totals-" + UUID.randomUUID();
        a.setName(name);
        a.setSlug(slug);
        a.setEmail(slug + "@example.org");
        a.setPassword("secret-password");
        a.setType("APS");
        return associationService.create(a).getId();
    }
}
