package com.associago.report;

import com.associago.document.DocumentExportService;
import com.associago.shared.tenant.AssociationScope;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;

/** Spreadsheet (.xlsx) copies of the reports of the active association; another association's records answer 404. */
@RestController
@RequestMapping("/api/v1/reports")
public class SpreadsheetExportController {

    public static final MediaType XLSX = DocumentExportService.XLSX;

    private final SpreadsheetExportService exports;
    private final AssociationScope scope;
    private final DocumentExportService register;

    public SpreadsheetExportController(SpreadsheetExportService exports, AssociationScope scope, DocumentExportService register) {
        this.exports = exports;
        this.scope = scope;
        this.register = register;
    }

    @GetMapping("/finance/year/{year}/xlsx")
    public ResponseEntity<byte[]> financeYear(@PathVariable int year, Locale locale) throws Exception {
        Long associationId = scope.required();
        return DocumentExportService.response(register.export(associationId, "MOVEMENTS", String.valueOf(year), locale, XLSX,
                () -> exports.financeYear(associationId, year, locale)));
    }

    @GetMapping("/activities/{id}/xlsx")
    public ResponseEntity<byte[]> activity(@PathVariable Long id, Locale locale) throws Exception {
        Long associationId = scope.required();
        // The register row exists only when the file does: an activity of another association rolls it back.
        return DocumentExportService.response(register.export(associationId, "ACTIVITY_REGISTER", String.valueOf(id), locale, XLSX,
                () -> exports.activity(associationId, id, locale)));
    }
}
