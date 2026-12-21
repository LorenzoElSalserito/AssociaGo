package com.associago.transfer;

import com.associago.shared.i18n.Messages;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.opencsv.exceptions.CsvException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/data/members")
public class MemberTransferController {
    private final MemberTransferService service;
    private final Messages messages;

    public MemberTransferController(MemberTransferService service, Messages messages) {
        this.service = service;
        this.messages = messages;
    }

    @GetMapping({"/template", "/export"})
    public ResponseEntity<byte[]> download(@RequestParam String format, @RequestParam Long associationId,
            HttpServletRequest request) throws Exception {
        boolean template = request.getRequestURI().endsWith("/template");
        List<Map<String, String>> rows = template ? service.example() : service.exportRows(associationId);
        byte[] content = service.serialize(rows, format, template);
        String type = switch (format) {
            case "json" -> "application/json;charset=UTF-8";
            case "ods" -> MemberSpreadsheetOds.MIME;
            case "xlsx" -> "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            default -> "text/csv;charset=UTF-8";
        };
        String fileName = "associago-soci-" + (template ? "modello" : "export") + "." + format;
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + fileName + "\"")
                .contentType(MediaType.parseMediaType(type))
                .body(content);
    }

    @PostMapping({"/preview", "/import"})
    public Map<String, Object> upload(@RequestParam MultipartFile file, @RequestParam Long associationId,
            HttpServletRequest request) throws Exception {
        return service.importRows(associationId, service.parse(file), request.getRequestURI().endsWith("/preview"));
    }

    @ExceptionHandler({IllegalArgumentException.class, JsonProcessingException.class, CsvException.class})
    public ResponseEntity<Map<String, String>> invalid(Exception error) {
        String message = error instanceof IllegalArgumentException
                ? messages.describe(error)
                : messages.get("transfer.invalidFile");
        return ResponseEntity.badRequest().body(Map.of("message", message));
    }
}
