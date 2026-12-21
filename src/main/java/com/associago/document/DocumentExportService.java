package com.associago.document;

import com.associago.association.repository.AssociationRepository;
import com.associago.shared.i18n.LocalizedException;
import com.associago.shared.i18n.Messages;
import com.associago.shared.pdf.DocumentStamp;
import com.associago.storage.RemoteStorageService;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Callable;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Register of exported documents (TRD-PDF-005, PDF-006): every PDF and spreadsheet the app produces
 * gets a number printed on it, a file name made here ({@code type_detail_YYYYMMDD_HHMMSS.ext}, in the
 * language of the document) and a row with its SHA-256, so a copy shown later can be recognised.
 */
@Service
public class DocumentExportService {

    public static final MediaType XLSX = MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    public static final String SHA256_HEADER = "X-Document-Sha256";
    private static final DateTimeFormatter FILE_TIME = DateTimeFormatter.ofPattern("yyyyMMdd_HHmmss");
    private static final int MAX_LIST = 200;

    private final DocumentExportRepository repository;
    private final AssociationRepository associations;
    private final Messages messages;
    private final RemoteStorageService remoteStorage;

    /** A rendered and registered document, ready to be sent. */
    public record DocumentFile(byte[] bytes, String fileName, String sha256, String number, MediaType mediaType) {
    }

    public DocumentExportService(DocumentExportRepository repository, AssociationRepository associations, Messages messages,
                                 RemoteStorageService remoteStorage) {
        this.repository = repository;
        this.associations = associations;
        this.messages = messages;
        this.remoteStorage = remoteStorage;
    }

    /**
     * Registers a document, renders it with its stamp in effect and records the file it became.
     *
     * @param type   document kind, also the key {@code file.type.<type>} of its name (e.g. RECEIPT)
     * @param detail what distinguishes it, for the name (a number, a year, a title)
     */
    @Transactional(rollbackFor = Exception.class)
    public DocumentFile export(Long associationId, String type, String detail, Locale locale, MediaType mediaType,
                               Callable<byte[]> rendering) throws Exception {
        // An unknown association is "not found", never a failed insert in the register.
        if (associationId == null || !associations.existsById(associationId)) {
            throw new LocalizedException("error.notFound");
        }
        DocumentExport row = new DocumentExport();
        row.setAssociationId(associationId);
        row.setDocumentType(type);
        row.setSubject(detail == null ? null : truncate(detail, 200));
        row.setFormat(extension(mediaType));
        row.setLocale(locale.getLanguage());
        row.setGeneratedAt(LocalDateTime.now(ZoneOffset.UTC).withNano(0));
        row = repository.save(row);

        DocumentStamp stamp = new DocumentStamp(row.getNumber(), row.getGeneratedAt());
        byte[] bytes = stamp.during(rendering);
        row.setFileName(fileName(type, detail, stamp, locale, row.getFormat()));
        row.setSha256(sha256(bytes));
        row.setSizeBytes((long) bytes.length);
        repository.save(row);
        remoteStorage.copyDocument(associationId, row.getFileName(), bytes, row.getSha256(), row.getGeneratedAt());
        return new DocumentFile(bytes, row.getFileName(), row.getSha256(), stamp.number(), mediaType);
    }

    /** The download: the file under its register name, with its fingerprint in a header. */
    public static ResponseEntity<byte[]> response(DocumentFile file) {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(file.fileName()).build().toString())
                .header(SHA256_HEADER, file.sha256())
                .contentType(file.mediaType())
                .body(file.bytes());
    }

    /** The association's latest exports, newest first. */
    public List<DocumentExport> recent(Long associationId, int limit) {
        return repository.findByAssociationIdOrderByGeneratedAtDescIdDesc(associationId,
                PageRequest.of(0, Math.max(1, Math.min(limit, MAX_LIST))));
    }

    /** The exports of the association whose file has exactly this SHA-256. */
    public List<DocumentExport> withFingerprint(Long associationId, String sha256) {
        if (sha256 == null || !sha256.trim().matches("[0-9a-fA-F]{64}")) {
            return List.of();
        }
        return repository.findByAssociationIdAndSha256(associationId, sha256.trim().toLowerCase(Locale.ROOT));
    }

    /** File extension of a media type the app exports: pdf, xlsx or csv. */
    static String extension(MediaType mediaType) {
        if (XLSX.isCompatibleWith(mediaType)) {
            return "xlsx";
        }
        return "csv".equals(mediaType.getSubtype()) ? "csv" : "pdf";
    }

    String fileName(String type, String detail, DocumentStamp stamp, Locale locale, String extension) {
        String kind = slug(messages.get(locale, "file.type." + type));
        String what = slug(detail);
        return (what.isEmpty() ? kind : kind + "_" + what) + "_" + FILE_TIME.format(stamp.localTime()) + "." + extension;
    }

    /** ASCII, lower case, words joined by hyphens: safe as a file name on every system. */
    public static String slug(String text) {
        if (text == null) {
            return "";
        }
        String plain = Normalizer.normalize(text.replace('ł', 'l').replace('Ł', 'L'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-").replaceAll("(^-+|-+$)", "");
        return plain.length() > 60 ? plain.substring(0, 60).replaceAll("-+$", "") : plain;
    }

    static String sha256(byte[] bytes) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private static String truncate(String text, int max) {
        return text.length() > max ? text.substring(0, max) : text;
    }
}
