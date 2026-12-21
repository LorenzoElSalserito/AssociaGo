package com.associago.document;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/** One file the app produced for an association (TRD-PDF-006): never changed once its file exists. */
@Entity
@Table(name = "document_exports")
public class DocumentExport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "association_id", nullable = false)
    private Long associationId;

    @Column(name = "document_type", nullable = false, length = 40)
    private String documentType;

    @Column(length = 200)
    private String subject;

    @Column(name = "file_name")
    private String fileName;

    @Column(nullable = false, length = 10)
    private String format;

    @Column(length = 10)
    private String locale;

    @Column(length = 64)
    private String sha256;

    @Column(name = "size_bytes")
    private Long sizeBytes;

    /** UTC. */
    @Column(name = "generated_at", nullable = false)
    private LocalDateTime generatedAt;

    public Long getId() { return id; }
    public Long getAssociationId() { return associationId; }
    public void setAssociationId(Long associationId) { this.associationId = associationId; }
    public String getDocumentType() { return documentType; }
    public void setDocumentType(String documentType) { this.documentType = documentType; }
    public String getSubject() { return subject; }
    public void setSubject(String subject) { this.subject = subject; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }
    public String getLocale() { return locale; }
    public void setLocale(String locale) { this.locale = locale; }
    public String getSha256() { return sha256; }
    public void setSha256(String sha256) { this.sha256 = sha256; }
    public Long getSizeBytes() { return sizeBytes; }
    public void setSizeBytes(Long sizeBytes) { this.sizeBytes = sizeBytes; }
    public LocalDateTime getGeneratedAt() { return generatedAt; }

    /** Register number as printed on the document: year of generation and a six-digit sequence (2026-000123). */
    public String getNumber() {
        return id == null || generatedAt == null ? null : String.format(java.util.Locale.ROOT, "%d-%06d", generatedAt.getYear(), id);
    }
    public void setGeneratedAt(LocalDateTime generatedAt) { this.generatedAt = generatedAt; }
}
