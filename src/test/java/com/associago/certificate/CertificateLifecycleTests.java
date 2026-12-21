package com.associago.certificate;

import com.associago.activity.Activity;
import com.associago.activity.ActivityParticipant;
import com.associago.activity.ActivityService;
import com.associago.activity.repository.ActivityParticipantRepository;
import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.attendance.AttendanceRecord;
import com.associago.attendance.AttendanceService;
import com.associago.attendance.AttendanceSession;
import com.associago.shared.i18n.LocalizedException;
import com.associago.user.User;
import com.associago.user.UserService;
import java.io.File;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** TRD-CRT-002/003, ACT-006, §8.4: verifiable from the QR code, withdrawn or replaced, minimum attendance. */
@SpringBootTest
class CertificateLifecycleTests {

    static {
        if (System.getProperty("associago.data.path") == null) {
            File tmp = new File(System.getProperty("java.io.tmpdir"), "associago-test-" + UUID.randomUUID());
            // noinspection ResultOfMethodCallIgnored
            tmp.mkdirs();
            System.setProperty("associago.data.path", tmp.getAbsolutePath());
        }
    }

    @Autowired private CertificateService certificates;
    @Autowired private IssuedCertificateRepository issuedRepository;
    @Autowired private AssociationService associationService;
    @Autowired private UserService userService;
    @Autowired private ActivityService activityService;
    @Autowired private ActivityParticipantRepository participants;
    @Autowired private AttendanceService attendance;

    private final List<Long> associations = new ArrayList<>();
    private Association association;
    private User anna;
    private User bruno;
    private Activity course;
    private CertificateTemplate template;

    @BeforeEach
    void setUp() {
        association = association();
        anna = person("Anna");
        bruno = person("Bruno");
        course = new Activity();
        course.setAssociationId(association.getId());
        course.setName("Corso di primo soccorso");
        course.setCategory("COURSE");
        course.setStartDate(LocalDate.of(2026, 9, 1));
        course = activityService.save(course);
        enrol(anna);
        enrol(bruno);
        // Four sessions: Anna attends three (one late), Bruno one.
        String[][] marks = {{"PRESENT", "ABSENT"}, {"LATE", "PRESENT"}, {"PRESENT", "EXCUSED"}, {"ABSENT", "ABSENT"}};
        for (int i = 0; i < marks.length; i++) {
            AttendanceSession session = new AttendanceSession();
            session.setActivityId(course.getId());
            session.setDate(LocalDate.of(2026, 9, 1 + 7 * i));
            session = attendance.createSession(session);
            mark(session, anna, marks[i][0]);
            mark(session, bruno, marks[i][1]);
        }
        template = new CertificateTemplate();
        template.setAssociationId(association.getId());
        template.setName("Attestato di frequenza");
        template.setType("ATTENDANCE");
        template.setBodyHtml("<p>{{firstName}} {{lastName}} ha frequentato {{activityName}}</p>");
        template.setMinAttendancePercent(50);
        template = certificates.saveTemplate(template);
    }

    // Certificates block the deletion of their template (RESTRICT), which other tests reach by deleting associations.
    @AfterEach
    void removeCertificates() {
        for (Long id : associations) {
            issuedRepository.deleteAll(issuedRepository.findByAssociationId(id));
        }
        associations.clear();
    }

    @Test
    void onlyPeopleWhoReachTheMinimumAttendanceReceiveTheCertificate() {
        List<CertificateService.Eligibility> eligibility = certificates.eligibility(template.getId(), course.getId(), association.getId());

        assertThat(eligibility).filteredOn(e -> e.userId().equals(anna.getId())).singleElement()
                .satisfies(e -> {
                    assertThat(e.percent()).isEqualTo(75);
                    assertThat(e.eligible()).isTrue();
                });
        assertThat(eligibility).filteredOn(e -> e.userId().equals(bruno.getId())).singleElement()
                .satisfies(e -> {
                    assertThat(e.attended()).isEqualTo(1);
                    assertThat(e.eligible()).isFalse();
                });
        assertThat(certificates.batchIssueForActivity(template.getId(), course.getId(), association.getId(), null))
                .extracting(IssuedCertificate::getUserId).containsExactly(anna.getId());
        assertThatThrownBy(() -> certificates.issueCertificate(template.getId(), bruno.getId(), association.getId(), course.getId(), null, null))
                .isInstanceOf(LocalizedException.class).hasMessage("error.certificate.attendanceBelowMinimum");

        template.setMinAttendancePercent(null);
        certificates.saveTemplate(template);
        assertThat(certificates.eligibility(template.getId(), course.getId(), association.getId()))
                .allMatch(CertificateService.Eligibility::eligible);
        template.setMinAttendancePercent(101);
        assertThatThrownBy(() -> certificates.saveTemplate(template)).hasMessage("error.certificate.invalidMinimum");
        Association other = association();
        assertThatThrownBy(() -> certificates.eligibility(template.getId(), course.getId(), other.getId())).hasMessage("error.notFound");
    }

    @Test
    void theNumberAndTheCodeInTheQrCodeAreEnoughToVerifyTheCertificate() throws Exception {
        IssuedCertificate cert = issueToAnna();

        assertThat(cert.getVerificationCode()).matches("[0-9a-f]{64}").isEqualTo(CertificateService.verificationCode(cert));
        assertThat(cert.getQrCodeData()).contains("\"cert\":\"" + cert.getCertificateNumber() + "\"", "\"code\":\"" + cert.getVerificationCode() + "\"");
        assertThat(certificates.findByVerificationCode(cert.getCertificateNumber(), cert.getVerificationCode().toUpperCase(Locale.ROOT)))
                .get().extracting(IssuedCertificate::getId).isEqualTo(cert.getId());
        assertThat(certificates.findByVerificationCode("CERT-0000-0000", cert.getVerificationCode())).isEmpty();
        assertThat(text(certificates.generatePdf(cert.getId(), Locale.ITALIAN))).contains(cert.getVerificationCode());

        // A certificate from before the code gets it the first time its PDF is made.
        cert.setVerificationCode(null);
        cert.setQrCodeData(null);
        issuedRepository.save(cert);
        certificates.generatePdf(cert.getId(), Locale.ITALIAN);
        assertThat(issuedRepository.findById(cert.getId()).orElseThrow().getVerificationCode()).isEqualTo(CertificateService.verificationCode(cert));
    }

    @Test
    void aWithdrawnCertificateStaysInTheRegisterAndSaysSo() throws Exception {
        IssuedCertificate cert = issueToAnna();
        Association other = association();

        assertThatThrownBy(() -> certificates.revoke(cert.getId(), association.getId(), " ")).hasMessage("error.certificate.reasonRequired");
        assertThatThrownBy(() -> certificates.revoke(cert.getId(), other.getId(), "Errore")).hasMessage("error.notFound");
        IssuedCertificate revoked = certificates.revoke(cert.getId(), association.getId(), "Dati errati");

        assertThat(revoked.getStatus()).isEqualTo(CertificateService.REVOKED);
        assertThat(revoked.getRevokedAt()).isNotNull();
        assertThat(revoked.getRevokedReason()).isEqualTo("Dati errati");
        assertThatThrownBy(() -> certificates.revoke(cert.getId(), association.getId(), "Ancora")).hasMessage("error.certificate.notIssued");
        assertThat(text(certificates.generatePdf(cert.getId(), Locale.ITALIAN))).contains("Attestato revocato il", "Dati errati");
    }

    @Test
    void aReplacedCertificatePointsToTheNewOne() throws Exception {
        IssuedCertificate old = issueToAnna();

        IssuedCertificate fresh = certificates.replace(old.getId(), association.getId(), "Nome corretto", null);

        IssuedCertificate stored = issuedRepository.findById(old.getId()).orElseThrow();
        assertThat(stored.getStatus()).isEqualTo(CertificateService.REPLACED);
        assertThat(stored.getReplacedById()).isEqualTo(fresh.getId());
        assertThat(fresh.getStatus()).isEqualTo(CertificateService.ISSUED);
        assertThat(fresh.getUserId()).isEqualTo(anna.getId());
        assertThat(fresh.getCertificateNumber()).isNotEqualTo(old.getCertificateNumber());
        assertThat(fresh.getVerificationCode()).isNotEqualTo(old.getVerificationCode());
        assertThat(certificates.replacement(stored)).get().extracting(IssuedCertificate::getCertificateNumber)
                .isEqualTo(fresh.getCertificateNumber());
        assertThat(text(certificates.generatePdf(old.getId(), Locale.ENGLISH))).contains("Certificate replaced by no. " + fresh.getCertificateNumber());
    }

    private IssuedCertificate issueToAnna() {
        return certificates.issueCertificate(template.getId(), anna.getId(), association.getId(), course.getId(), null, null);
    }

    private Association association() {
        String marker = UUID.randomUUID().toString().substring(0, 8);
        Association fresh = new Association();
        fresh.setName("Circolo " + marker);
        fresh.setSlug("cert-" + marker);
        fresh.setEmail(marker + "@example.invalid");
        fresh.setPassword("certificate-password");
        fresh.setType("APS");
        Association saved = associationService.create(fresh);
        associations.add(saved.getId());
        return saved;
    }

    private User person(String firstName) {
        User user = new User();
        user.setFirstName(firstName);
        user.setLastName("Test");
        user.setTaxCode(firstName.toUpperCase(Locale.ROOT) + UUID.randomUUID().toString().substring(0, 8));
        return userService.save(user);
    }

    private void enrol(User user) {
        ActivityParticipant participant = new ActivityParticipant();
        participant.setActivityId(course.getId());
        participant.setUser(user);
        participant.setRegistrationDate(LocalDate.of(2026, 9, 1));
        participants.save(participant);
    }

    private void mark(AttendanceSession session, User user, String status) {
        AttendanceRecord record = new AttendanceRecord();
        record.setSessionId(session.getId());
        record.setUserId(user.getId());
        record.setStatus(status);
        attendance.createRecord(record);
    }

    private static String text(byte[] pdf) throws Exception {
        try (var document = Loader.loadPDF(pdf)) {
            return new PDFTextStripper().getText(document);
        }
    }
}
