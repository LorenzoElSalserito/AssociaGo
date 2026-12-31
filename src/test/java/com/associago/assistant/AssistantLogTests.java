package com.associago.assistant;

import com.associago.assistant.AssistantFixture.Person;
import com.associago.association.AssociationService;
import com.associago.compliance.AuditEntry;
import com.associago.compliance.AuditLogRepository;
import com.associago.compliance.AuditService;
import com.associago.event.repository.EventRepository;
import com.associago.security.account.AccountRole;
import com.associago.security.account.AccountSessions;
import com.associago.security.account.AppAccountRepository;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;

import static com.associago.assistant.AssistantFixture.EVERY_READ;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** ADR-020 §4: the activity log has the line before the call runs, and without the line nothing runs. */
class AssistantLogTests extends AssistantTestData {

    @Autowired private MockMvc mockMvc;
    @Autowired private AssociationService associations;
    @Autowired private AppAccountRepository accounts;
    @Autowired private AccountSessions sessions;
    @Autowired private PasswordEncoder encoder;
    @Autowired private AuditLogRepository log;
    @Autowired private EventRepository events;
    @MockitoSpyBean private AuditService audit;
    private AssistantFixture app;

    @BeforeEach
    void prepare() {
        app = new AssistantFixture(mockMvc, associations, accounts, sessions, encoder);
    }

    @Test
    void everyCallIsRecordedOrDoesNotRun() throws Exception {
        long id = app.association("Circolo del Registro");
        Person admin = app.person(id, AccountRole.ADMIN);
        app.settings(admin, true, false);
        String reads = app.token(admin, EVERY_READ);
        String writes = app.token(admin, List.of("activities:write"));
        Map<String, Object> event = Map.of("name", "Festa", "start", "2027-05-01T10:00:00");

        app.local(reads, "/finance/summary").andExpect(status().isOk());
        app.local(reads, "/events", event).andExpect(status().isForbidden());
        app.local(writes, "/events", event).andExpect(status().isCreated());
        List<AuditEntry> lines = log.findAll().stream().filter(entry -> Long.valueOf(id).equals(entry.getAssociationId()))
                .filter(entry -> List.of("AI_READ", "AI_DENIED", "AI_WRITE", "CREATE").contains(entry.getAction())).toList();
        assertThat(lines).extracting(AuditEntry::getAction, AuditEntry::getDescription, AuditEntry::getActorName)
                .contains(org.assertj.core.groups.Tuple.tuple("AI_READ", "get_financial_summary (Assistant)", "Account ADMIN"),
                        org.assertj.core.groups.Tuple.tuple("AI_DENIED", "create_event (Assistant)", "Account ADMIN"),
                        org.assertj.core.groups.Tuple.tuple("AI_WRITE", "create_event (Assistant)", "Account ADMIN"));
        // The event the assistant created carries the name of the person, as if made in the app.
        assertThat(lines).filteredOn(entry -> "Event".equals(entry.getEntityType())).singleElement()
                .satisfies(entry -> assertThat(entry.getActorName()).isEqualTo("Account ADMIN"));

        doThrow(new DataAccessResourceFailureException("log full")).when(audit)
                .logAs(any(), any(), any(), anyString(), anyString(), any(), any());
        try {
            app.local(writes, "/events", event).andExpect(status().isServiceUnavailable())
                    .andExpect(jsonPath("$.code").value("assistant.logUnavailable"));
            app.local(reads, "/association").andExpect(status().isServiceUnavailable());
        } finally {
            reset(audit);
        }
        assertThat(events.findByAssociationId(id)).hasSize(1);
    }
}
