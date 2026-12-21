package com.associago.stats;

import com.associago.stats.dto.ActivityStatsDTO;
import com.associago.stats.dto.AssemblyStatsDTO;
import com.associago.stats.dto.FinancialStatsDTO;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping({"/api/stats", "/api/v1/stats"})
public class StatsController {

    private final StatsService statsService;

    private final com.associago.shared.tenant.AssociationScope scope;

    public StatsController(StatsService statsService, com.associago.shared.tenant.AssociationScope scope) {
        this.statsService = statsService;
        this.scope = scope;
    }

    // Treasury and events of the association of the request (S-05). Members are still
    // counted globally: the members table has no association yet (B-14).
    @GetMapping("/general")
    public ResponseEntity<Map<String, Object>> getGeneralStats() {
        return ResponseEntity.ok(statsService.getGeneralStats(scope.required()));
    }

    @GetMapping("/activities/{id}")
    public ResponseEntity<ActivityStatsDTO> getActivityStats(@PathVariable Long id) {
        return ResponseEntity.ok(statsService.getActivityStats(id));
    }

    @GetMapping("/assemblies/{id}")
    public ResponseEntity<AssemblyStatsDTO> getAssemblyStats(@PathVariable Long id) {
        return ResponseEntity.ok(statsService.getAssemblyStats(id));
    }

    @GetMapping("/financial")
    public ResponseEntity<FinancialStatsDTO> getFinancialStats(@RequestParam Long associationId, @RequestParam int year) {
        return ResponseEntity.ok(statsService.getFinancialStats(associationId, year));
    }
}
