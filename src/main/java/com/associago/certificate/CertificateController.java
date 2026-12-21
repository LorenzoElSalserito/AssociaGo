package com.associago.certificate;

import com.associago.certificate.dto.CertificateTemplateDTO;
import com.associago.certificate.dto.CertificateTemplateUpsertDTO;
import com.associago.certificate.dto.IssuedCertificateDTO;
import com.associago.certificate.mapper.CertificateMapper;
import com.associago.association.AssociationService;
import com.associago.document.DocumentExportService;
import com.associago.shared.i18n.Messages;
import com.associago.shared.tenant.AssociationScope;
import com.associago.user.UserService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;

@RestController
@RequestMapping("/api/v1/certificates")
public class CertificateController {

    private final CertificateService certificateService;
    private final AssociationScope scope;
    private final AssociationService associations;
    private final UserService users;
    private final Messages messages;
    private final DocumentExportService exports;

    /** Why a certificate is withdrawn or replaced; required. */
    public record ReasonRequest(String reason) {
    }

    public CertificateController(CertificateService certificateService, AssociationScope scope,
                                 AssociationService associations, UserService users, Messages messages,
                                 DocumentExportService exports) {
        this.certificateService = certificateService;
        this.scope = scope;
        this.associations = associations;
        this.users = users;
        this.messages = messages;
        this.exports = exports;
    }

    // --- Templates ---

    @GetMapping("/templates")
    public List<CertificateTemplateDTO> getTemplates(@RequestParam Long associationId) {
        return certificateService.getTemplates(associationId).stream()
                .map(CertificateMapper::toDTO)
                .toList();
    }

    @GetMapping("/templates/{id}")
    public CertificateTemplateDTO getTemplate(@PathVariable Long id) {
        return CertificateMapper.toDTO(certificateService.getTemplate(id));
    }

    @PostMapping("/templates")
    public CertificateTemplateDTO createTemplate(@RequestBody CertificateTemplateUpsertDTO template) {
        CertificateTemplate entity = CertificateMapper.toEntity(template);
        return CertificateMapper.toDTO(certificateService.saveTemplate(entity));
    }

    @PutMapping("/templates/{id}")
    public CertificateTemplateDTO updateTemplate(@PathVariable Long id, @RequestBody CertificateTemplateUpsertDTO template) {
        CertificateTemplate entity = certificateService.getTemplate(id);
        CertificateMapper.updateEntity(entity, template);
        entity.setId(id);
        return CertificateMapper.toDTO(certificateService.saveTemplate(entity));
    }

    @DeleteMapping("/templates/{id}")
    public ResponseEntity<Void> deleteTemplate(@PathVariable Long id) {
        certificateService.deleteTemplate(id);
        return ResponseEntity.noContent().build();
    }

    // --- Issue ---

    @GetMapping
    public List<IssuedCertificateDTO> getIssued(@RequestParam Long associationId) {
        return certificateService.getIssuedByAssociation(associationId).stream()
                .map(CertificateMapper::toDTO)
                .toList();
    }

    @PostMapping("/issue")
    public IssuedCertificateDTO issue(@RequestParam Long templateId,
                                    @RequestParam Long userId,
                                    @RequestParam Long associationId,
                                    @RequestParam(required = false) Long activityId,
                                    @RequestParam(required = false) Long eventId,
                                    @RequestParam(required = false) Long issuedBy) {
        return CertificateMapper.toDTO(certificateService.issueCertificate(templateId, userId, associationId, activityId, eventId, issuedBy));
    }

    @PostMapping("/batch/activity/{activityId}")
    public List<IssuedCertificateDTO> batchActivity(@PathVariable Long activityId,
                                                   @RequestParam Long templateId,
                                                   @RequestParam Long associationId,
                                                   @RequestParam(required = false) Long issuedBy) {
        return certificateService.batchIssueForActivity(templateId, activityId, associationId, issuedBy).stream()
                .map(CertificateMapper::toDTO)
                .toList();
    }

    @PostMapping("/batch/event/{eventId}")
    public List<IssuedCertificateDTO> batchEvent(@PathVariable Long eventId,
                                                @RequestParam Long templateId,
                                                @RequestParam Long associationId,
                                                @RequestParam(required = false) Long issuedBy) {
        return certificateService.batchIssueForEvent(templateId, eventId, associationId, issuedBy).stream()
                .map(CertificateMapper::toDTO)
                .toList();
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id, Locale locale) throws Exception {
        Long associationId = scope.required();
        IssuedCertificate cert = certificateService.issuedOf(id, associationId);
        return DocumentExportService.response(exports.export(associationId, "CERTIFICATE", cert.getCertificateNumber(),
                locale, MediaType.APPLICATION_PDF, () -> certificateService.generatePdf(id, locale)));
    }

    @PostMapping("/{id}/revoke")
    public IssuedCertificateDTO revoke(@PathVariable Long id, @RequestBody ReasonRequest request) {
        return CertificateMapper.toDTO(certificateService.revoke(id, scope.required(), request == null ? null : request.reason()));
    }

    @PostMapping("/{id}/replace")
    public IssuedCertificateDTO replace(@PathVariable Long id, @RequestBody ReasonRequest request) {
        return CertificateMapper.toDTO(certificateService.replace(id, scope.required(),
                request == null ? null : request.reason(), null));
    }

    /** Who of the activity reaches the template's minimum attendance (all, when it has none). */
    @GetMapping("/eligibility/activity/{activityId}")
    public List<CertificateService.Eligibility> eligibility(@PathVariable Long activityId, @RequestParam Long templateId) {
        return certificateService.eligibility(templateId, activityId, scope.required());
    }

    /**
     * Verification of a certificate shown by its holder: number and verification code (printed on the
     * certificate and in its QR code), or number and checksum of a PDF copy. Valid only while issued.
     */
    @GetMapping("/verify")
    public ResponseEntity<Map<String, Object>> verifyCertificate(
            @RequestParam String number,
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String checksum) {
        IssuedCertificate cert = code != null
                ? certificateService.findByVerificationCode(number, code).orElse(null)
                : checksum != null ? certificateService.findByCertificateNumberAndChecksum(number, checksum) : null;
        Map<String, Object> response = new LinkedHashMap<>();
        if (cert == null) {
            response.put("valid", false);
            response.put("message", messages.get("certificate.verifyNotFound"));
            return ResponseEntity.ok(response);
        }
        String status = cert.getStatus() == null ? CertificateService.ISSUED : cert.getStatus();
        response.put("valid", CertificateService.ISSUED.equals(status));
        response.put("certificateNumber", cert.getCertificateNumber());
        response.put("issueDate", cert.getIssueDate());
        response.put("title", cert.getTitle());
        response.put("status", status);
        response.put("associationId", cert.getAssociationId());
        response.put("associationName", associations.findById(cert.getAssociationId()).map(a -> a.getName()).orElse(null));
        response.put("holder", users.findById(cert.getUserId())
                .map(u -> (Objects.toString(u.getFirstName(), "") + " " + Objects.toString(u.getLastName(), "")).trim()).orElse(null));
        response.put("revokedAt", cert.getRevokedAt());
        response.put("revokedReason", cert.getRevokedReason());
        response.put("replacedBy", certificateService.replacement(cert).map(IssuedCertificate::getCertificateNumber).orElse(null));
        return ResponseEntity.ok(response);
    }
}
