package com.associago.communication;

import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.member.MemberConsent;
import com.associago.member.MemberService;
import com.associago.member.repository.MemberConsentRepository;
import com.associago.membership.MembershipService;
import com.associago.membership.UserAssociation;
import com.associago.shared.i18n.LocalizedException;
import com.associago.user.User;
import com.associago.user.UserService;
import java.io.File;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeast;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/** TRD-COM-005, MEM-005, DAT-032: informational communications reach only the people with a valid consent. */
@SpringBootTest
class CommunicationConsentTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired private CommunicationService communicationService;
    @Autowired private CommunicationRecipientRepository recipientRepository;
    @Autowired private AssociationService associationService;
    @Autowired private UserService userService;
    @Autowired private MembershipService membershipService;
    @Autowired private MemberService memberService;
    @Autowired private MemberConsentRepository consentRepository;
    @MockitoBean private JavaMailSender mailSender;

    private Association association;
    private String marker;
    private final List<Long> created = new ArrayList<>();

    @BeforeEach
    void setUp() {
        marker = UUID.randomUUID().toString().substring(0, 8);
        association = association("Circolo " + marker, marker);
        clearInvocations(mailSender);
    }

    // Consents keep their association (no cascade, ADR-007): other tests of this context delete every association.
    @AfterEach
    void removeConsents() {
        for (Long id : created) {
            consentRepository.deleteAll(consentRepository.findByAssociationId(id));
        }
        created.clear();
    }

    @Test
    void informationalMessagesReachOnlyPeopleWithAValidEmailConsent() {
        User agreed = member("agreed");
        User none = member("none");
        User withdrawn = member("withdrawn");
        User expired = member("expired");
        User imagesOnly = member("images");
        memberService.grantConsent(agreed.getId(), association.getId(), "COMMUNICATIONS_EMAIL", null, LocalDateTime.now().plusDays(30));
        MemberConsent toWithdraw = memberService.grantConsent(withdrawn.getId(), association.getId(), "COMMUNICATIONS_EMAIL", "CONSENT", null);
        memberService.revokeConsent(toWithdraw.getId(), association.getId());
        MemberConsent ended = memberService.grantConsent(expired.getId(), association.getId(), "communications_email", null, null);
        ended.setExpiresAt(LocalDateTime.now().minusDays(1));
        consentRepository.save(ended);
        memberService.grantConsent(imagesOnly.getId(), association.getId(), "IMAGES", null, null);

        Communication comm = communication("INFORMATIONAL");
        communicationService.resolveRecipients(comm.getId());

        Map<String, CommunicationRecipient> byEmail = recipientRepository.findByCommunicationId(comm.getId()).stream()
                .collect(Collectors.toMap(CommunicationRecipient::getEmail, Function.identity()));
        assertThat(byEmail).hasSize(5);
        assertThat(byEmail.get(agreed.getEmail()).getStatus()).isEqualTo("PENDING");
        for (User left : List.of(none, withdrawn, expired, imagesOnly)) {
            assertThat(byEmail.get(left.getEmail()).getStatus()).as(left.getFirstName()).isEqualTo("EXCLUDED");
            assertThat(byEmail.get(left.getEmail()).getErrorMessage()).isEqualTo("NO_CONSENT");
        }
        assertThat(communicationService.getById(comm.getId()).getTotalRecipients()).isEqualTo(1);

        Communication sent = communicationService.send(comm.getId(), null);

        List<SimpleMailMessage> mails = sentMails();
        assertThat(mails).extracting(m -> m.getTo()[0]).containsExactly(agreed.getEmail());
        assertThat(mails.get(0).getText()).contains("Ciao agreed").contains(association.getName());
        assertThat(sent.getDeliveredCount()).isEqualTo(1);
        assertThat(sent.getStatus()).isEqualTo("SENT");
    }

    @Test
    void aConsentWithdrawnAfterTheListWasMadeStopsTheMessage() {
        User person = member("late");
        MemberConsent consent = memberService.grantConsent(person.getId(), association.getId(), "COMMUNICATIONS_EMAIL", null, null);
        Communication comm = communication("INFORMATIONAL");
        communicationService.resolveRecipients(comm.getId());
        memberService.revokeConsent(consent.getId(), association.getId());

        communicationService.send(comm.getId(), null);

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
        assertThat(recipientRepository.findByCommunicationId(comm.getId()))
                .extracting(CommunicationRecipient::getStatus).containsExactly("EXCLUDED");
    }

    @Test
    void institutionalMessagesReachEveryMemberWithoutTheConsentLine() {
        User person = member("everyone");
        Communication comm = communication(null);
        assertThat(comm.getPurpose()).isEqualTo("INSTITUTIONAL");

        communicationService.send(comm.getId(), null);

        List<SimpleMailMessage> mails = sentMails();
        assertThat(mails).extracting(m -> m.getTo()[0]).containsExactly(person.getEmail());
        assertThat(mails.get(0).getText()).doesNotContain(association.getName());
    }

    @Test
    void changingThePurposeOfADraftResolvesItsRecipientsAgain() {
        member("draft");
        Communication comm = communication("INSTITUTIONAL");
        communicationService.resolveRecipients(comm.getId());
        assertThat(recipientRepository.findByCommunicationId(comm.getId())).hasSize(1);

        Communication details = communicationService.getById(comm.getId());
        details.setPurpose("INFORMATIONAL");
        communicationService.update(comm.getId(), details);

        assertThat(recipientRepository.findByCommunicationId(comm.getId())).isEmpty();
        communicationService.resolveRecipients(comm.getId());
        assertThat(recipientRepository.findByCommunicationId(comm.getId()))
                .extracting(CommunicationRecipient::getStatus).containsExactly("EXCLUDED");
    }

    @Test
    void consentsAndPurposesAreValidatedAndStayInTheirAssociation() {
        User person = member("rules");
        Long id = association.getId();
        assertThatThrownBy(() -> communication("NEWSLETTERS")).isInstanceOf(LocalizedException.class)
                .hasMessage("error.communication.invalidPurpose");
        assertThatThrownBy(() -> memberService.grantConsent(person.getId(), id, "SPAM", null, null))
                .hasMessage("error.consent.invalidType");
        assertThatThrownBy(() -> memberService.grantConsent(person.getId(), id, "IMAGES", "BECAUSE", null))
                .hasMessage("error.consent.invalidBasis");
        assertThatThrownBy(() -> memberService.grantConsent(person.getId(), id, "IMAGES", null, LocalDateTime.now().minusMinutes(1)))
                .hasMessage("error.consent.expiryInPast");

        Association other = association("Altro " + marker, "o" + marker);
        assertThatThrownBy(() -> memberService.grantConsent(person.getId(), other.getId(), "IMAGES", null, null))
                .hasMessage("error.notFound");
        MemberConsent consent = memberService.grantConsent(person.getId(), id, "THIRD_PARTIES", "legitimate_interests", null);
        assertThat(consent.getLawfulBasis()).isEqualTo("LEGITIMATE_INTERESTS");
        assertThat(consent.isActive()).isTrue();
        assertThatThrownBy(() -> memberService.revokeConsent(consent.getId(), other.getId())).hasMessage("error.notFound");
        assertThat(memberService.revokeConsent(consent.getId(), id).isActive()).isFalse();
    }

    private List<SimpleMailMessage> sentMails() {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, atLeast(0)).send(captor.capture());
        return captor.getAllValues().stream().filter(m -> m.getTo()[0].contains(marker)).toList();
    }

    private Communication communication(String purpose) {
        Communication draft = new Communication();
        draft.setAssociationId(association.getId());
        draft.setSubject("Notizie");
        draft.setBodyText("");
        draft.setBodyHtml("<p>Ciao {{name}}</p>");
        draft.setPurpose(purpose);
        return communicationService.create(draft);
    }

    private Association association(String name, String slug) {
        Association fresh = new Association();
        fresh.setName(name);
        fresh.setSlug(slug);
        fresh.setEmail(slug + "@example.invalid");
        fresh.setPassword("consent-password");
        fresh.setType("APS");
        Association saved = associationService.create(fresh);
        created.add(saved.getId());
        return saved;
    }

    private User member(String firstName) {
        User user = new User();
        user.setFirstName(firstName);
        user.setLastName("Consenso");
        user.setEmail(firstName + "-" + marker + "@example.invalid");
        user = userService.save(user);
        UserAssociation membership = new UserAssociation();
        membership.setAssociation(association);
        membership.setUser(user);
        membership.setRole("MEMBER");
        membership.setStatus("ACTIVE");
        membership.setJoinDate(LocalDate.now());
        membershipService.save(membership);
        return user;
    }
}
