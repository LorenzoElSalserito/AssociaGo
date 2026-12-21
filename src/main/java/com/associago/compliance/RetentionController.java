package com.associago.compliance;

import com.associago.shared.tenant.AssociationScope;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Retention of personal data for the active association: who is due, and the confirmed anonymization. */
@RestController
@RequestMapping("/api/v1/privacy/retention")
public class RetentionController {

    /** The people the user confirmed, among those the overview listed. */
    public record Confirmation(List<Long> userIds) {
    }

    private final RetentionService service;
    private final AssociationScope scope;

    public RetentionController(RetentionService service, AssociationScope scope) {
        this.service = service;
        this.scope = scope;
    }

    @GetMapping
    public RetentionService.Overview overview() {
        return service.overview(scope.required());
    }

    @PostMapping("/anonymize")
    public RetentionService.Result anonymize(@RequestBody Confirmation body) {
        return service.run(scope.required(), body == null ? null : body.userIds());
    }
}
