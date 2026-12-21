package com.associago.member;

import com.associago.shared.i18n.LocalizedException;
import com.associago.member.dto.MemberDTO;
import com.associago.member.mapper.MemberMapper;
import com.associago.shared.tenant.AssociationScope;
import com.associago.utils.FiscalCodeUtils;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * Members of the active association, read from the single person registry
 * (ADR-015). Persons and memberships are written through /v1/users and
 * /v1/memberships; the legacy archive is read-only, so create, update and
 * delete are gone from here.
 */
@RestController
@RequestMapping("/api/v1/members")
public class MemberController {

    private final MemberService memberService;
    private final AssociationScope scope;

    public MemberController(MemberService memberService, AssociationScope scope) {
        this.memberService = memberService;
        this.scope = scope;
    }

    @GetMapping
    public ResponseEntity<List<MemberDTO>> getAllMembers() {
        return ResponseEntity.ok(memberService.getMembers(scope.required()).stream().map(MemberMapper::toDTO).toList());
    }

    /** {@code id} is the person id; 404 when the person is not a member of the active association. */
    @GetMapping("/{id}")
    public ResponseEntity<MemberDTO> getMemberById(@PathVariable Long id) {
        return memberService.getMember(id, scope.required())
                .map(MemberMapper::toDTO)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // --- Duplicate Detection ---

    @GetMapping("/check-duplicates")
    public ResponseEntity<List<MemberDTO>> checkDuplicates(@RequestParam(required = false) String email,
                                                            @RequestParam(required = false) String fiscalCode) {
        List<MemberDTO> duplicates = memberService.findDuplicates(email, fiscalCode).stream()
                .map(MemberMapper::toDTO)
                .toList();
        return ResponseEntity.ok(duplicates);
    }

    // --- Consent Management ---

    @GetMapping("/{id}/consents")
    public ResponseEntity<List<MemberConsent>> getConsents(@PathVariable Long id) {
        return ResponseEntity.ok(memberService.getConsents(id, scope.required()));
    }

    @PostMapping("/{id}/consents")
    public ResponseEntity<MemberConsent> grantConsent(@PathVariable Long id,
                                                       @RequestParam String consentType,
                                                       @RequestParam(required = false) String lawfulBasis,
                                                       @RequestParam(required = false) LocalDate expiresOn) {
        // A consent given "until" a day lasts through that day.
        LocalDateTime expiresAt = expiresOn == null ? null : expiresOn.plusDays(1).atStartOfDay();
        return ResponseEntity.ok(memberService.grantConsent(id, scope.required(), consentType, lawfulBasis, expiresAt));
    }

    @PostMapping("/consents/{consentId}/revoke")
    public ResponseEntity<MemberConsent> revokeConsent(@PathVariable Long consentId) {
        return ResponseEntity.ok(memberService.revokeConsent(consentId, scope.required()));
    }

    // --- Fiscal Code ---

    @PostMapping("/calculate-fiscal-code")
    public ResponseEntity<Map<String, String>> calculateFiscalCode(@RequestBody Map<String, Object> payload) {
        try {
            String firstName = (String) payload.get("firstName");
            String lastName = (String) payload.get("lastName");
            String gender = (String) payload.get("gender");
            String birthPlaceCode = (String) payload.get("birthPlaceCode");
            String birthDateStr = (String) payload.get("birthDate");

            if (birthDateStr == null) throw new LocalizedException("error.member.birthDateRequired");
            LocalDate birthDate = LocalDate.parse(birthDateStr);

            String fc = FiscalCodeUtils.calculate(firstName, lastName, birthDate, gender, birthPlaceCode);
            return ResponseEntity.ok(Map.of("fiscalCode", fc));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }
}
