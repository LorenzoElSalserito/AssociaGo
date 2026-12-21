package com.associago.member;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "member_consents")
public class MemberConsent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Legacy archive id, kept for older AssociaGo versions (ADR-015): read-only here.
    @Column(name = "member_id", insertable = false, updatable = false)
    private Long memberId;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "association_id", nullable = false)
    private Long associationId;

    @Column(name = "consent_type", nullable = false)
    private String consentType;

    @Column(name = "lawful_basis")
    private String lawfulBasis;

    private boolean granted = false;

    @Column(name = "granted_at")
    private LocalDateTime grantedAt;

    @Column(name = "revoked_at")
    private LocalDateTime revokedAt;

    // Optional end of the consent (ADR-007): after it the consent counts as not given.
    @Column(name = "expires_at")
    private LocalDateTime expiresAt;

    private String notes;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getMemberId() { return memberId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public Long getAssociationId() { return associationId; }
    public void setAssociationId(Long associationId) { this.associationId = associationId; }
    public String getConsentType() { return consentType; }
    public void setConsentType(String consentType) { this.consentType = consentType; }
    public String getLawfulBasis() { return lawfulBasis; }
    public void setLawfulBasis(String lawfulBasis) { this.lawfulBasis = lawfulBasis; }
    public boolean isGranted() { return granted; }
    public void setGranted(boolean granted) { this.granted = granted; }
    public LocalDateTime getGrantedAt() { return grantedAt; }
    public void setGrantedAt(LocalDateTime grantedAt) { this.grantedAt = grantedAt; }
    public LocalDateTime getRevokedAt() { return revokedAt; }
    public void setRevokedAt(LocalDateTime revokedAt) { this.revokedAt = revokedAt; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }

    /** Given, not withdrawn and not expired at {@code now}. */
    public boolean isActiveAt(LocalDateTime now) {
        return granted && revokedAt == null && (expiresAt == null || expiresAt.isAfter(now));
    }

    /** Whether the consent holds now; sent to the client as {@code active}. */
    @Transient
    public boolean isActive() {
        return isActiveAt(LocalDateTime.now());
    }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
