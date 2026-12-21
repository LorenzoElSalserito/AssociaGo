package com.associago.config;

import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.sql.SQLException;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/database")
public class DatabaseSettingsController {

    private final DatabaseSettingsService settings;
    private final Messages messages;

    public DatabaseSettingsController(DatabaseSettingsService settings, Messages messages) {
        this.settings = settings;
        this.messages = messages;
    }

    @GetMapping
    public Map<String, Object> get() {
        return settings.view();
    }

    @PostMapping("/test")
    public Map<String, Object> test(@RequestBody AppConfig input) throws SQLException {
        return settings.test(input);
    }

    @PostMapping
    public Map<String, Object> save(@RequestBody AppConfig input) throws SQLException, java.io.IOException {
        return settings.save(input);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, String>> error(Exception e) {
        // Never expose a JDBC URL or credentials in renderer messages.
        return ResponseEntity.badRequest().body(Map.of("message",
                e instanceof LocalizedException ? messages.describe(e) : messages.get("db.failed")));
    }
}
