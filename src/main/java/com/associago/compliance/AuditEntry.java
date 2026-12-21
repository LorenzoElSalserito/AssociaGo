package com.associago.compliance;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@org.hibernate.annotations.Immutable // append-only (ADR-006, S-02): rows are inserted, never updated
@Table(name = "audit_log")
public class AuditEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "association_id")
    private Long associationId;

    /** Name of the association when the entry was written; kept after the association is gone. */
    @Column(name = "association_label", updatable = false)
    private String associationLabel;

    @Column(name = "user_id")
    private Long userId;

    @Column(nullable = false)
    private String action;

    @Column(name = "entity_type", nullable = false)
    private String entityType;

    @Column(name = "entity_id")
    private Long entityId;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "old_value", columnDefinition = "TEXT")
    private String oldValue;

    @Column(name = "new_value", columnDefinition = "TEXT")
    private String newValue;

    @Column(name = "ip_address")
    private String ipAddress;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    // Who acted (B-15): the signed-in account and the name it had; empty for the system's own jobs.
    @Column(name = "actor_account_id")
    private Long actorAccountId;

    @Column(name = "actor_name", length = 200)
    private String actorName;

    /** Who acted: the signed-in account, unless the entry names one already (sign-in, first account, recovery). */
    @PrePersist
    void stampActor() {
        if (actorName != null) {
            return;
        }
        com.associago.security.CurrentAccount.get().ifPresent(principal -> {
            actorAccountId = principal.accountId();
            actorName = principal.displayName();
        });
    }

    public void actedBy(Long accountId, String name) {
        this.actorAccountId = accountId;
        this.actorName = name;
    }

    public Long getActorAccountId() { return actorAccountId; }
    public String getActorName() { return actorName; }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getAssociationId() { return associationId; }
    public void setAssociationId(Long associationId) { this.associationId = associationId; }

    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public String getEntityType() { return entityType; }
    public void setEntityType(String entityType) { this.entityType = entityType; }

    public Long getEntityId() { return entityId; }
    public void setEntityId(Long entityId) { this.entityId = entityId; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getOldValue() { return oldValue; }
    public void setOldValue(String oldValue) { this.oldValue = oldValue; }

    public String getNewValue() { return newValue; }
    public void setNewValue(String newValue) { this.newValue = newValue; }

    public String getIpAddress() { return ipAddress; }
    public void setIpAddress(String ipAddress) { this.ipAddress = ipAddress; }

    public LocalDateTime getCreatedAt() { return createdAt; }

    public String getArea() { return AuditAreas.areaOf(entityType); }

    public String getAssociationLabel() { return associationLabel; }
    public void setAssociationLabel(String associationLabel) { this.associationLabel = associationLabel; }
}
