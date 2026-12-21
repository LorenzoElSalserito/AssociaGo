package com.associago.certificate;

import com.associago.activity.Activity;
import com.associago.activity.ActivityParticipant;
import com.associago.activity.ActivityService;
import com.associago.association.Association;
import com.associago.association.AssociationService;
import com.associago.attendance.AttendanceRecord;
import com.associago.attendance.AttendanceService;
import com.associago.attendance.AttendanceSession;
import com.associago.event.Event;
import com.associago.event.EventParticipant;
import com.associago.event.EventService;
import com.associago.shared.SignatureResolver;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;
import com.associago.shared.pdf.DocumentStamp;
import com.associago.shared.pdf.PdfDocument;
import com.associago.shared.pdf.PdfFooter;
import com.associago.shared.pdf.PdfText;
import com.associago.user.User;
import com.associago.user.UserService;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.client.j2se.MatrixToImageWriter;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import javax.imageio.ImageIO;

@Service
public class CertificateService {

    public static final String ISSUED = "ISSUED";
    public static final String REVOKED = "REVOKED";
    public static final String REPLACED = "REPLACED";
    /** Attendance statuses that count as having attended a session. */
    private static final Set<String> ATTENDED = Set.of("PRESENT", "LATE");
    private static final Color WITHDRAWN = new Color(181, 43, 58);

    /** Whether a person may receive an activity certificate under the template's minimum attendance. */
    public record Eligibility(Long userId, String firstName, String lastName, int sessions, int attended,
                              Integer percent, boolean eligible) {
    }

    private final CertificateTemplateRepository templateRepository;
    private final IssuedCertificateRepository issuedRepository;
    private final UserService userService;
    private final ActivityService activityService;
    private final EventService eventService;
    private final AssociationService associationService;
    private final SignatureResolver signatureResolver;
    private final AttendanceService attendanceService;
    private final Messages messages;

    /** Without attendance: enough to lay out a certificate (PDF tests); no minimum attendance can be checked. */
    public CertificateService(CertificateTemplateRepository templateRepository,
                              IssuedCertificateRepository issuedRepository,
                              UserService userService,
                              ActivityService activityService,
                              EventService eventService,
                              AssociationService associationService,
                              SignatureResolver signatureResolver,
                              Messages messages) {
        this(templateRepository, issuedRepository, userService, activityService, eventService, associationService,
                signatureResolver, null, messages);
    }

    @Autowired
    public CertificateService(CertificateTemplateRepository templateRepository,
                              IssuedCertificateRepository issuedRepository,
                              UserService userService,
                              ActivityService activityService,
                              EventService eventService,
                              AssociationService associationService,
                              SignatureResolver signatureResolver,
                              AttendanceService attendanceService,
                              Messages messages) {
        this.templateRepository = templateRepository;
        this.issuedRepository = issuedRepository;
        this.userService = userService;
        this.activityService = activityService;
        this.eventService = eventService;
        this.associationService = associationService;
        this.signatureResolver = signatureResolver;
        this.attendanceService = attendanceService;
        this.messages = messages;
    }

    // --- Templates ---

    public List<CertificateTemplate> getTemplates(Long associationId) {
        return templateRepository.findByAssociationId(associationId);
    }

    public CertificateTemplate getTemplate(Long id) {
        return templateRepository.findById(id)
                .orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    @Transactional
    public CertificateTemplate saveTemplate(CertificateTemplate template) {
        Integer minimum = template.getMinAttendancePercent();
        if (minimum != null && (minimum < 0 || minimum > 100)) {
            throw new LocalizedException("error.certificate.invalidMinimum");
        }
        template.setUpdatedAt(LocalDateTime.now());
        return templateRepository.save(template);
    }

    @Transactional
    public void deleteTemplate(Long id) {
        templateRepository.deleteById(id);
    }

    // --- Issued Certificates ---

    public List<IssuedCertificate> getIssuedByAssociation(Long associationId) {
        return issuedRepository.findByAssociationId(associationId);
    }

    public List<IssuedCertificate> getIssuedByActivity(Long activityId) {
        return issuedRepository.findByActivityId(activityId);
    }

    public List<IssuedCertificate> getIssuedByEvent(Long eventId) {
        return issuedRepository.findByEventId(eventId);
    }

    /**
     * Issues a single certificate for a specific user.
     */
    @Transactional
    public IssuedCertificate issueCertificate(Long templateId, Long userId, Long associationId,
                                               Long activityId, Long eventId, Long issuedBy) {
        CertificateTemplate template = getTemplate(templateId);
        if (activityId != null && template.getMinAttendancePercent() != null) {
            Eligibility check = eligibility(template, activityId).stream()
                    .filter(e -> e.userId().equals(userId)).findFirst()
                    .orElse(new Eligibility(userId, null, null, 0, 0, null, false));
            if (!check.eligible()) {
                throw new LocalizedException("error.certificate.attendanceBelowMinimum",
                        check.percent() == null ? "0" : String.valueOf(check.percent()),
                        String.valueOf(template.getMinAttendancePercent()));
            }
        }
        return create(template, userId, associationId, activityId, eventId, issuedBy);
    }

    private IssuedCertificate create(CertificateTemplate template, Long userId, Long associationId,
                                     Long activityId, Long eventId, Long issuedBy) {
        Long templateId = template.getId();
        // issued_certificates.user_id references users(id): recipients are the people listed in Soci.
        User recipient = userService.findById(userId)
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        Association association = associationService.findById(associationId).orElse(new Association());

        String body = mergeCertificateBody(template.getBodyHtml(), recipient, association, activityId, eventId);

        IssuedCertificate cert = new IssuedCertificate();
        cert.setAssociationId(associationId);
        cert.setTemplateId(templateId);
        cert.setUserId(userId);
        cert.setActivityId(activityId);
        cert.setEventId(eventId);
        cert.setCertificateNumber(generateCertNumber(associationId));
        cert.setIssueDate(LocalDate.now());
        cert.setIssuedBy(issuedBy);
        cert.setTitle(template.getName());
        cert.setBodySnapshot(body);
        cert.setSignatories(buildSignatories(association, template.getSignatoryRoles()));
        cert.setStatus(ISSUED);
        sealForVerification(cert);
        return issuedRepository.save(cert);
    }

    /**
     * Batch issue certificates for all participants of an activity.
     */
    @Transactional
    public List<IssuedCertificate> batchIssueForActivity(Long templateId, Long activityId,
                                                          Long associationId, Long issuedBy) {
        CertificateTemplate template = getTemplate(templateId);
        // With a minimum attendance, people below it are left out (TRD-ACT-006); eligibility() lists them.
        Set<Long> eligible = new HashSet<>();
        if (template.getMinAttendancePercent() != null) {
            eligibility(template, activityId).stream().filter(Eligibility::eligible).forEach(e -> eligible.add(e.userId()));
        }
        List<IssuedCertificate> issued = new ArrayList<>();
        for (ActivityParticipant p : activityService.findParticipantsByActivityId(activityId)) {
            if (p.isActive() && p.getUser() != null
                    && (template.getMinAttendancePercent() == null || eligible.contains(p.getUser().getId()))) {
                issued.add(create(template, p.getUser().getId(), associationId, activityId, null, issuedBy));
            }
        }
        return issued;
    }

    /**
     * Batch issue certificates for all participants of an event.
     */
    @Transactional
    public List<IssuedCertificate> batchIssueForEvent(Long templateId, Long eventId,
                                                       Long associationId, Long issuedBy) {
        CertificateTemplate template = getTemplate(templateId);
        List<IssuedCertificate> issued = new ArrayList<>();
        for (EventParticipant p : eventService.getParticipants(eventId)) {
            // Guests have no user record and cannot receive a nominal certificate.
            if (p.getUser() != null) {
                issued.add(create(template, p.getUser().getId(), associationId, null, eventId, issuedBy));
            }
        }
        return issued;
    }

    /**
     * Generates a PDF for a specific issued certificate, in the requested language, signed by the
     * template's signatory roles (Impostazioni › Firme, falling back to the Organigramma).
     */
    public byte[] generatePdf(Long issuedCertificateId, Locale locale) throws IOException {
        IssuedCertificate cert = issuedRepository.findById(issuedCertificateId)
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        // Certificates issued before the verification code get it the first time their PDF is made.
        if (cert.getVerificationCode() == null) {
            sealForVerification(cert);
            cert = issuedRepository.save(cert);
        }
        CertificateTemplate template = getTemplate(cert.getTemplateId());
        List<String> roles = signatoryRoles(template.getSignatoryRoles());
        List<SignatureResolver.SignerInfo> signers = roles.isEmpty() || cert.getAssociationId() == null
                ? List.of() : signatureResolver.resolveSigners(cert.getAssociationId(), roles);

        byte[] pdfBytes = renderPdf(cert, template, signers, locale);
        try {
            cert.setChecksum(HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(pdfBytes)));
            issuedRepository.save(cert);
        } catch (Exception e) {
            // Non-critical
        }
        return pdfBytes;
    }

    /** Lays out the certificate: centred title, number and date, body, signatures and QR code. */
    public byte[] renderPdf(IssuedCertificate cert, CertificateTemplate template,
                            List<SignatureResolver.SignerInfo> signers, Locale locale) throws IOException {
        boolean landscape = "LANDSCAPE".equals(template.getOrientation());
        PDRectangle size = landscape ? new PDRectangle(PDRectangle.A4.getHeight(), PDRectangle.A4.getWidth()) : PDRectangle.A4;

        try (PdfDocument pdf = new PdfDocument(size, null)) {
            float pageWidth = pdf.width();
            float pageHeight = pdf.height();
            String title = cert.getTitle() == null ? "" : cert.getTitle();
            pdf.textCentered(pageWidth / 2, pageHeight - 100, pdf.fit(title, pdf.bold, 24, pdf.contentWidth()), pdf.bold, 24);
            pdf.textCentered(pageWidth / 2, pageHeight - 125, messages.get(locale, "certificate.numberAndDate",
                    Objects.requireNonNullElse(cert.getCertificateNumber(), ""), PdfText.date(cert.getIssueDate(), locale)),
                    pdf.regular, 10);
            String withdrawn = withdrawnNotice(cert, locale);
            if (withdrawn != null) {
                String line = pdf.fit(withdrawn, pdf.bold, 12, pdf.contentWidth());
                pdf.text(pageWidth / 2 - pdf.textWidth(line, pdf.bold, 12) / 2, pageHeight - 145, line, pdf.bold, 12, WITHDRAWN);
            }

            // Body (plain text rendering of the HTML snapshot)
            String plainBody = cert.getBodySnapshot() != null
                    ? cert.getBodySnapshot()
                        .replaceAll("(?i)<br\\s*/?>|</p>", "\n")
                        .replaceAll("<[^>]*>", "")
                        .replace("&nbsp;", " ").replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
                        .trim()
                    : "";
            pdf.moveTo(pageHeight - 170);
            pdf.paragraph(pdf.left() + 20, plainBody, pdf.regular, 13);

            float qrSize = 80;
            List<PdfDocument.SignatureBlock> blocks = (signers == null ? List.<SignatureResolver.SignerInfo>of() : signers).stream()
                    .map(signer -> signer.toBlock(messages, locale))
                    .toList();
            if (!blocks.isEmpty()) {
                pdf.moveTo(Math.min(pdf.y() - 20, 40 + qrSize + 115));
                pdf.signatures(null, blocks);
            }

            if (cert.getQrCodeData() != null) {
                byte[] qrPng = renderQrCodePng(cert.getQrCodeData(), 150);
                pdf.image(qrPng, "qr.png", pageWidth - qrSize - 30, 20, qrSize, qrSize);
            }
            if (cert.getVerificationCode() != null) {
                pdf.text(pdf.left(), 24, messages.get(locale, "certificate.verificationCode", cert.getVerificationCode()),
                        pdf.regular, 7, PdfDocument.MUTED);
            }
            // The shared warning and the register stamp, in small type under the verification code.
            String made = PdfFooter.stampLine(messages, locale, DocumentStamp.current());
            float madeWidth = pdf.textWidth(made, pdf.regular, 6);
            pdf.text(pdf.left(), 12, pdf.fit(messages.get(locale, "pdf.disclaimer"), pdf.italic, 6,
                    pageWidth - qrSize - 60 - pdf.left() - madeWidth - 12), pdf.italic, 6, PdfDocument.MUTED);
            pdf.text(pageWidth - qrSize - 60 - madeWidth, 12, made, pdf.regular, 6, PdfDocument.MUTED);
            return pdf.finish(null);
        }
    }

    /** Roles listed in the template JSON (e.g. ["PRESIDENT","SECRETARY"]), lower-cased for the resolver. */
    static List<String> signatoryRoles(String signatoryRolesJson) {
        if (signatoryRolesJson == null) {
            return List.of();
        }
        List<String> roles = new ArrayList<>();
        java.util.regex.Matcher matcher = java.util.regex.Pattern.compile("[A-Za-z_]+").matcher(signatoryRolesJson);
        while (matcher.find()) {
            String role = matcher.group().toLowerCase(Locale.ROOT);
            if (!roles.contains(role)) {
                roles.add(role);
            }
        }
        return roles;
    }

    // --- QR Code ---

    /**
     * Writes the verification code and the QR payload that carries it (TRD §8.4): number and code are
     * enough to check the certificate, without the PDF file.
     */
    void sealForVerification(IssuedCertificate cert) {
        cert.setVerificationCode(verificationCode(cert));
        cert.setQrCodeData(String.format("{\"cert\":\"%s\",\"assoc\":%d,\"date\":\"%s\",\"code\":\"%s\"}",
                cert.getCertificateNumber(), cert.getAssociationId(),
                cert.getIssueDate() != null ? cert.getIssueDate().toString() : "", cert.getVerificationCode()));
    }

    /** SHA-256 of what the certificate states: the same content always gives the same code. */
    static String verificationCode(IssuedCertificate cert) {
        String content = String.join("\n", "associago-certificate-v1",
                String.valueOf(cert.getAssociationId()), Objects.toString(cert.getCertificateNumber(), ""),
                String.valueOf(cert.getUserId()), Objects.toString(cert.getIssueDate(), ""),
                Objects.toString(cert.getTitle(), ""), Objects.toString(cert.getBodySnapshot(), ""));
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(content.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private String withdrawnNotice(IssuedCertificate cert, Locale locale) {
        String when = cert.getRevokedAt() == null ? "" : PdfText.date(cert.getRevokedAt().toLocalDate(), locale);
        if (REVOKED.equals(cert.getStatus())) {
            return messages.get(locale, "certificate.revokedNotice", when, Objects.toString(cert.getRevokedReason(), ""));
        }
        if (REPLACED.equals(cert.getStatus())) {
            String number = cert.getReplacedById() == null ? "" : issuedRepository.findById(cert.getReplacedById())
                    .map(IssuedCertificate::getCertificateNumber).orElse("");
            return messages.get(locale, "certificate.replacedNotice", number, when);
        }
        return null;
    }

    // --- Withdrawal and replacement (TRD-CRT-003) ---

    /** Withdraws an issued certificate of the association; it stays in the register with the reason. */
    @Transactional
    public IssuedCertificate revoke(Long id, Long associationId, String reason) {
        IssuedCertificate cert = issuedOf(id, associationId);
        withdraw(cert, REVOKED, reason);
        return issuedRepository.save(cert);
    }

    /** Withdraws a certificate and issues a new one from the same template for the same person; returns the new one. */
    @Transactional
    public IssuedCertificate replace(Long id, Long associationId, String reason, Long issuedBy) {
        IssuedCertificate old = issuedOf(id, associationId);
        withdraw(old, REPLACED, reason);
        IssuedCertificate fresh = create(getTemplate(old.getTemplateId()), old.getUserId(), associationId,
                old.getActivityId(), old.getEventId(), issuedBy);
        old.setReplacedById(fresh.getId());
        issuedRepository.save(old);
        return fresh;
    }

    IssuedCertificate issuedOf(Long id, Long associationId) {
        return issuedRepository.findById(id).filter(c -> Objects.equals(c.getAssociationId(), associationId))
                .orElseThrow(() -> new LocalizedException("error.notFound"));
    }

    private static void withdraw(IssuedCertificate cert, String status, String reason) {
        if (cert.getStatus() != null && !ISSUED.equals(cert.getStatus())) {
            throw new LocalizedException("error.certificate.notIssued");
        }
        if (reason == null || reason.isBlank()) {
            throw new LocalizedException("error.certificate.reasonRequired");
        }
        cert.setStatus(status);
        cert.setRevokedAt(LocalDateTime.now(ZoneOffset.UTC));
        cert.setRevokedReason(reason.trim());
    }

    // --- Minimum attendance (TRD-ACT-006) ---

    /** Attendance of every active participant of the activity against the template's minimum. */
    public List<Eligibility> eligibility(Long templateId, Long activityId, Long associationId) {
        CertificateTemplate template = getTemplate(templateId);
        boolean ours = Objects.equals(template.getAssociationId(), associationId) && activityService.findById(activityId)
                .map(a -> Objects.equals(a.getAssociationId(), associationId)).orElse(false);
        if (!ours) {
            throw new LocalizedException("error.notFound");
        }
        return eligibility(template, activityId);
    }

    private List<Eligibility> eligibility(CertificateTemplate template, Long activityId) {
        List<AttendanceSession> sessions = attendanceService.getSessionsByActivity(activityId);
        Map<Long, Integer> attended = new HashMap<>();
        for (AttendanceSession session : sessions) {
            for (AttendanceRecord record : attendanceService.getRecordsBySession(session.getId())) {
                if (record.getUserId() != null && record.getStatus() != null && ATTENDED.contains(record.getStatus())) {
                    attended.merge(record.getUserId(), 1, Integer::sum);
                }
            }
        }
        Integer minimum = template.getMinAttendancePercent();
        List<Eligibility> result = new ArrayList<>();
        for (ActivityParticipant p : activityService.findParticipantsByActivityId(activityId)) {
            if (!p.isActive() || p.getUser() == null) {
                continue;
            }
            User user = p.getUser();
            int count = attended.getOrDefault(user.getId(), 0);
            Integer percent = sessions.isEmpty() ? null : count * 100 / sessions.size();
            boolean eligible = minimum == null || (percent != null && percent >= minimum);
            result.add(new Eligibility(user.getId(), user.getFirstName(), user.getLastName(), sessions.size(), count,
                    percent, eligible));
        }
        return result;
    }

    /**
     * Renders a QR code as a PNG byte array from the given text payload.
     */
    private byte[] renderQrCodePng(String payload, int size) {
        try {
            QRCodeWriter writer = new QRCodeWriter();
            BitMatrix matrix = writer.encode(payload, BarcodeFormat.QR_CODE, size, size,
                    Map.of(EncodeHintType.MARGIN, 1));
            BufferedImage image = MatrixToImageWriter.toBufferedImage(matrix);
            ByteArrayOutputStream pngOut = new ByteArrayOutputStream();
            ImageIO.write(image, "PNG", pngOut);
            return pngOut.toByteArray();
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Retrieves the certificate for public verification by number and checksum of a PDF copy.
     */
    public IssuedCertificate findByCertificateNumberAndChecksum(String number, String checksum) {
        return issuedRepository.findByCertificateNumberAndChecksum(number, checksum).stream().findFirst().orElse(null);
    }

    /** The certificate with this number and verification code (printed and in the QR code), if any. */
    public Optional<IssuedCertificate> findByVerificationCode(String number, String code) {
        if (number == null || code == null) {
            return Optional.empty();
        }
        return issuedRepository.findByVerificationCode(code.trim().toLowerCase(Locale.ROOT))
                .filter(c -> number.trim().equals(c.getCertificateNumber()));
    }

    /** The certificate that replaced this one, for the verification answer. */
    public Optional<IssuedCertificate> replacement(IssuedCertificate cert) {
        return cert.getReplacedById() == null ? Optional.empty() : issuedRepository.findById(cert.getReplacedById());
    }

    // --- Helpers ---

    private String mergeCertificateBody(String bodyHtml, User member, Association association,
                                         Long activityId, Long eventId) {
        String body = bodyHtml;
        body = body.replace("{{firstName}}", member.getFirstName() != null ? member.getFirstName() : "");
        body = body.replace("{{lastName}}", member.getLastName() != null ? member.getLastName() : "");
        body = body.replace("{{fiscalCode}}", member.getTaxCode() != null ? member.getTaxCode() : "");
        body = body.replace("{{associationName}}", association.getName() != null ? association.getName() : "");
        body = body.replace("{{date}}", PdfText.date(LocalDate.now(), messages.current()));

        if (activityId != null) {
            Activity activity = activityService.findById(activityId).orElse(null);
            if (activity != null) {
                body = body.replace("{{activityName}}", activity.getName() != null ? activity.getName() : "");
                body = body.replace("{{activityCategory}}", activity.getCategory() != null ? activity.getCategory() : "");
            }
        }
        if (eventId != null) {
            Event event = eventService.getEventById(eventId).orElse(null);
            if (event != null) {
                body = body.replace("{{eventName}}", event.getName() != null ? event.getName() : "");
                body = body.replace("{{eventType}}", event.getType() != null ? event.getType() : "");
            }
        }
        return body;
    }

    private String buildSignatories(Association association, String signatoryRolesJson) {
        // Build JSON array from association officer data
        StringBuilder sb = new StringBuilder("[");
        if (signatoryRolesJson != null && signatoryRolesJson.contains("PRESIDENT") && association.getPresident() != null) {
            sb.append("{\"name\":\"").append(association.getPresident()).append("\",\"role\":\"PRESIDENT\"}");
        }
        if (signatoryRolesJson != null && signatoryRolesJson.contains("SECRETARY") && association.getSecretary() != null) {
            if (sb.length() > 1) {
                sb.append(",");
            }
            sb.append("{\"name\":\"").append(association.getSecretary()).append("\",\"role\":\"SECRETARY\"}");
        }
        if (signatoryRolesJson != null && signatoryRolesJson.contains("TREASURER") && association.getTreasurer() != null) {
            if (sb.length() > 1) {
                sb.append(",");
            }
            sb.append("{\"name\":\"").append(association.getTreasurer()).append("\",\"role\":\"TREASURER\"}");
        }
        sb.append("]");
        return sb.toString();
    }

    private String generateCertNumber(Long associationId) {
        long count = issuedRepository.countByAssociationId(associationId);
        return String.format("CERT-%d-%04d", LocalDate.now().getYear(), count + 1);
    }
}
