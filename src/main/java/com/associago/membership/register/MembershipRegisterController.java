package com.associago.membership.register;

import com.associago.association.repository.AssociationRepository;
import com.associago.document.DocumentExportService;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.tenant.AssociationScope;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Locale;

/** The members register of the active association (ADR-015): read and export, never write. */
@RestController
@RequestMapping("/api/v1/memberships/register")
public class MembershipRegisterController {

    private final MembershipRegisterService service;
    private final MembershipRegisterExporter exporter;
    private final AssociationRepository associations;
    private final AssociationScope scope;
    private final DocumentExportService register;

    public MembershipRegisterController(MembershipRegisterService service, MembershipRegisterExporter exporter,
                                        AssociationRepository associations, AssociationScope scope,
                                        DocumentExportService register) {
        this.service = service;
        this.exporter = exporter;
        this.associations = associations;
        this.scope = scope;
        this.register = register;
    }

    @GetMapping
    public List<RegisterLine> lines(@RequestParam(required = false) Integer year) {
        return service.lines(scope.required(), year);
    }

    @GetMapping("/events")
    public List<MembershipRegisterEntry> events() {
        return service.events(scope.required());
    }

    @GetMapping("/export")
    public ResponseEntity<byte[]> export(@RequestParam(defaultValue = "pdf") String format,
                                         @RequestParam(required = false) Integer year, Locale locale) throws Exception {
        Long associationId = scope.required();
        var association = associations.findById(associationId).orElseThrow(() -> new LocalizedException("error.notFound"));
        List<RegisterLine> lines = service.lines(associationId, year);
        String detail = year == null ? null : String.valueOf(year);
        if ("csv".equals(format)) {
            return DocumentExportService.response(register.export(associationId, "MEMBERS_REGISTER", detail, locale,
                    MediaType.parseMediaType("text/csv;charset=UTF-8"), () -> exporter.csv(lines, locale)));
        }
        if ("xlsx".equals(format)) {
            return DocumentExportService.response(register.export(associationId, "MEMBERS_REGISTER", detail, locale,
                    DocumentExportService.XLSX, () -> exporter.xlsx(lines, association, year, locale)));
        }
        return DocumentExportService.response(register.export(associationId, "MEMBERS_REGISTER", detail, locale,
                MediaType.APPLICATION_PDF, () -> exporter.pdf(lines, association, year, locale)));
    }
}
