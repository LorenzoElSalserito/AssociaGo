package com.associago.review;

import com.associago.shared.tenant.AssociationScope;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

/** Guided completion of migrated data ("Completa i dati", ADR-015 §2). */
@RestController
@RequestMapping("/api/v1/data-review")
public class DataReviewController {

    private final DataReviewService service;
    private final AssociationScope scope;

    public DataReviewController(DataReviewService service, AssociationScope scope) {
        this.service = service;
        this.scope = scope;
    }

    @GetMapping
    public List<Map<String, Object>> list(@RequestParam(required = false) String status) {
        return service.list(scope.required(), status);
    }

    @GetMapping("/count")
    public Map<String, Long> count() {
        return Map.of("open", service.countOpen(scope.required()));
    }

    @PostMapping("/{id}/resolve")
    public Map<String, Object> resolve(@PathVariable long id, @RequestBody DataReviewService.Resolution resolution) {
        return service.resolve(id, resolution, scope.required());
    }
}
