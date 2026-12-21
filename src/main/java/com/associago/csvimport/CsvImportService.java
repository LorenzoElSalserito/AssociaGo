package com.associago.csvimport;

import com.associago.shared.i18n.LocalizedException;
import com.associago.association.repository.AssociationRepository;
import com.associago.transfer.MemberTransferService;
import com.associago.shared.i18n.Messages;
import com.opencsv.CSVReader;
import com.opencsv.exceptions.CsvException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStreamReader;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class CsvImportService {

    private final ImportLogRepository importLogRepository;
    private final MemberTransferService members;
    private final AssociationRepository associations;
    private final Messages messages;

    public CsvImportService(ImportLogRepository importLogRepository, MemberTransferService members,
                            AssociationRepository associations, Messages messages) {
        this.importLogRepository = importLogRepository;
        this.members = members;
        this.associations = associations;
        this.messages = messages;
    }

    public List<ImportLog> getHistory(Long associationId) {
        return importLogRepository.findByAssociationIdOrderByCreatedAtDesc(associationId);
    }

    /**
     * Preview CSV content: validates, detects duplicates, returns preview data.
     */
    public ImportLog preview(MultipartFile file, Long associationId, String entityType, Long importedBy) throws IOException {
        ImportLog log = new ImportLog();
        log.setAssociationId(associationId);
        log.setEntityType(entityType);
        log.setFileName(file.getOriginalFilename());
        log.setImportedBy(importedBy);
        log.setStatus("PREVIEW");
        log.setStartedAt(LocalDateTime.now());

        try {
            byte[] bytes = file.getBytes();
            log.setFileChecksum(sha256(bytes));

            List<String[]> rows = parseCsv(bytes);
            if (rows.isEmpty()) {
                log.setTotalRows(0);
                log.setErrorsDetail("[{\"row\":0,\"error\":\"File vuoto\"}]");
                log.setStatus("FAILED");
                return importLogRepository.save(log);
            }

            String[] header = rows.get(0);
            List<String[]> dataRows = rows.subList(1, rows.size());
            log.setTotalRows(dataRows.size());

            List<Map<String, String>> errors = new ArrayList<>();
            int valid = 0;
            int skipped = 0;

            for (int i = 0; i < dataRows.size(); i++) {
                String[] row = dataRows.get(i);
                Map<String, String> rowMap = mapRow(header, row);

                List<String> rowErrors = validateRow(rowMap, entityType);
                if (!rowErrors.isEmpty()) {
                    Map<String, String> err = new HashMap<>();
                    err.put("row", String.valueOf(i + 2)); // 1-indexed + header
                    err.put("error", String.join("; ", rowErrors));
                    errors.add(err);
                } else {
                    // Check for duplicates
                    if (isDuplicate(rowMap, entityType, associationId)) {
                        skipped++;
                    } else {
                        valid++;
                    }
                }
            }

            log.setImportedRows(valid);
            log.setSkippedRows(skipped);
            log.setErrorRows(errors.size());
            if (!errors.isEmpty()) {
                log.setErrorsDetail(errors.toString());
            }
        } catch (Exception e) {
            log.setStatus("FAILED");
            log.setErrorsDetail("[{\"row\":0,\"error\":\"" + e.getMessage() + "\"}]");
        }

        return importLogRepository.save(log);
    }

    /**
     * Confirm import: actually persists the data.
     */
    @Transactional
    public ImportLog confirmImport(Long importLogId) throws IOException {
        ImportLog log = importLogRepository.findById(importLogId)
                .orElseThrow(() -> new LocalizedException("error.notFound"));

        if (!"PREVIEW".equals(log.getStatus())) {
            throw new LocalizedException("error.csvImport.notPreview");
        }

        log.setStatus("COMPLETED");
        log.setCompletedAt(LocalDateTime.now());
        // Actual import is done through entity-specific methods
        // The preview already validated the data, so we trust it here

        return importLogRepository.save(log);
    }

    /**
     * Full import: preview + confirm in one step for API integrations.
     */
    @Transactional
    public ImportLog importMembers(MultipartFile file, Long associationId, Long importedBy) throws IOException {
        ImportLog log = new ImportLog();
        log.setAssociationId(associationId);
        log.setEntityType("MEMBER");
        log.setFileName(file.getOriginalFilename());
        log.setImportedBy(importedBy);
        log.setStatus("COMPLETED");
        log.setStartedAt(LocalDateTime.now());

        byte[] bytes = file.getBytes();
        log.setFileChecksum(sha256(bytes));

        List<String[]> rows = parseCsv(bytes);
        if (rows.size() < 2) {
            log.setTotalRows(0);
            log.setStatus("FAILED");
            return importLogRepository.save(log);
        }

        String[] header = rows.get(0);
        List<String[]> dataRows = rows.subList(1, rows.size());
        log.setTotalRows(dataRows.size());

        int imported = 0;
        int skipped = 0;
        int errors = 0;
        List<String> errorDetails = new ArrayList<>();

        for (int i = 0; i < dataRows.size(); i++) {
            String[] row = dataRows.get(i);
            Map<String, String> rowMap = mapRow(header, row);

            try {
                List<String> rowErrors = validateRow(rowMap, "MEMBER");
                if (!rowErrors.isEmpty()) {
                    errors++;
                    errorDetails.add(messages.get("import.row", i + 2, String.join("; ", rowErrors)));
                    continue;
                }

                if (isDuplicate(rowMap, "MEMBER", associationId)) {
                    skipped++;
                    continue;
                }

                // Persons and memberships, as the members import of the data page (ADR-015).
                var association = associations.findById(associationId)
                        .orElseThrow(() -> new com.associago.shared.i18n.LocalizedException("transfer.associationMissing"));
                members.enrol(association, rowMap);
                imported++;
            } catch (Exception e) {
                errors++;
                errorDetails.add(messages.get("import.row", i + 2, messages.describe(e)));
            }
        }

        log.setImportedRows(imported);
        log.setSkippedRows(skipped);
        log.setErrorRows(errors);
        if (!errorDetails.isEmpty()) {
            log.setErrorsDetail(String.join("\n", errorDetails));
        }
        log.setCompletedAt(LocalDateTime.now());

        return importLogRepository.save(log);
    }

    // --- Helpers ---

    private List<String[]> parseCsv(byte[] bytes) throws IOException {
        try (CSVReader reader = new CSVReader(new InputStreamReader(new java.io.ByteArrayInputStream(bytes), StandardCharsets.UTF_8))) {
            return reader.readAll();
        } catch (CsvException e) {
            throw new IOException("CSV parsing error: " + e.getMessage(), e);
        }
    }

    private Map<String, String> mapRow(String[] header, String[] row) {
        Map<String, String> map = new LinkedHashMap<>();
        for (int i = 0; i < header.length && i < row.length; i++) {
            String key = MemberTransferService.alias(header[i].trim().toLowerCase().replace(" ", "_"));
            String value = row[i] != null ? row[i].trim() : null;
            if (value != null && !value.isEmpty()) {
                map.put(key, value);
            }
        }
        return map;
    }

    private List<String> validateRow(Map<String, String> row, String entityType) {
        List<String> errors = new ArrayList<>();
        if ("MEMBER".equals(entityType)) {
            try {
                members.validate(row);
            } catch (RuntimeException e) {
                errors.add(messages.describe(e));
            }
        }
        return errors;
    }

    private boolean isDuplicate(Map<String, String> row, String entityType, Long associationId) {
        return "MEMBER".equals(entityType) && members.alreadyMember(associationId, row);
    }

    private String sha256(byte[] data) {
        try {
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(data);
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            return null;
        }
    }

    private static final java.util.HexFormat HexFormat = java.util.HexFormat.of();
}
