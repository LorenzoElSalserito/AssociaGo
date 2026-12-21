package com.associago.document;

import com.associago.shared.tenant.AssociationScope;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The register of exported documents of the active association, and the check of a file against it. */
@RestController
@RequestMapping("/api/v1/documents")
public class DocumentExportController {

    private final DocumentExportService exports;
    private final AssociationScope scope;

    public DocumentExportController(DocumentExportService exports, AssociationScope scope) {
        this.exports = exports;
        this.scope = scope;
    }

    @GetMapping("/exports")
    public List<DocumentExport> recent(@RequestParam(defaultValue = "50") int limit) {
        return exports.recent(scope.required(), limit);
    }

    /** The SHA-256 of a file (computed where the file is): which registered document it is, if any. */
    @GetMapping("/verify")
    public List<DocumentExport> verify(@RequestParam String sha256) {
        return exports.withFingerprint(scope.required(), sha256);
    }
}
