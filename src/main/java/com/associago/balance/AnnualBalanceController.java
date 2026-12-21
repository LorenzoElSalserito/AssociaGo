package com.associago.balance;

import com.associago.association.AssociationService;
import com.associago.balance.dto.AnnualBalanceDTO;
import com.associago.balance.dto.AnnualBalanceLineDTO;
import com.associago.balance.mapper.AnnualBalanceMapper;
import com.associago.document.DocumentExportService;
import com.associago.shared.SignatureResolver;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.tenant.AssociationScope;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Objects;

@RestController
@RequestMapping("/api/v1/balances")
public class AnnualBalanceController {

    private final AnnualBalanceService balanceService;
    private final AssociationService associationService;
    private final SignatureResolver signatureResolver;
    private final DocumentExportService exports;
    private final AssociationScope scope;

    public AnnualBalanceController(AnnualBalanceService balanceService,
                                   AssociationService associationService,
                                   SignatureResolver signatureResolver,
                                   DocumentExportService exports,
                                   AssociationScope scope) {
        this.balanceService = balanceService;
        this.associationService = associationService;
        this.signatureResolver = signatureResolver;
        this.exports = exports;
        this.scope = scope;
    }

    @GetMapping
    public List<AnnualBalanceDTO> getAll(@RequestParam Long associationId) {
        return balanceService.findByAssociation(associationId).stream()
                .map(AnnualBalanceMapper::toDTO)
                .toList();
    }

    @GetMapping("/{id}")
    public AnnualBalanceDTO getById(@PathVariable Long id) {
        return AnnualBalanceMapper.toDTO(balanceService.findById(id));
    }

    @GetMapping("/{id}/lines")
    public List<AnnualBalanceLineDTO> getLines(@PathVariable Long id) {
        return balanceService.getLines(id).stream()
                .map(AnnualBalanceMapper::toDTO)
                .toList();
    }

    @PostMapping("/compute")
    public AnnualBalanceDTO compute(@RequestParam Long associationId, @RequestParam Integer year) {
        return AnnualBalanceMapper.toDTO(balanceService.compute(associationId, year));
    }

    @PostMapping("/{id}/approve")
    public AnnualBalanceDTO approve(@PathVariable Long id,
                                 @RequestParam Long approvedBy,
                                 @RequestBody(required = false) String signatories) {
        return AnnualBalanceMapper.toDTO(balanceService.approve(id, approvedBy, signatories));
    }

    @GetMapping("/{id}/check-signers")
    public ResponseEntity<List<String>> checkMissingSigners(@PathVariable Long id) {
        AnnualBalance balance = balanceService.findById(id);
        List<String> missing = signatureResolver.getMissingSigners(
                balance.getAssociationId(), List.of("president", "secretary", "treasurer"));
        return ResponseEntity.ok(missing);
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> downloadPdf(@PathVariable Long id, Locale locale) throws Exception {
        Long associationId = scope.required();
        AnnualBalance balance = balanceService.findById(id);
        if (!Objects.equals(balance.getAssociationId(), associationId)) {
            throw new LocalizedException("error.notFound");
        }
        List<AnnualBalanceLine> lines = balanceService.getLines(id);
        var association = associationService.findById(associationId)
                .orElseThrow(() -> new LocalizedException("error.notFound"));
        var signers = signatureResolver.resolveSigners(associationId, List.of("president", "secretary", "treasurer"));
        return DocumentExportService.response(exports.export(associationId, "ANNUAL_BALANCE", String.valueOf(balance.getYear()),
                locale, MediaType.APPLICATION_PDF, () -> balanceService.generatePdf(balance, lines, association, signers, locale)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        balanceService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
