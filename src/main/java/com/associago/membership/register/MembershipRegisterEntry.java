package com.associago.membership.register;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.Immutable;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * One line of the legal members register (libro soci, ADR-015). Written only by
 * database triggers in the same transaction as the membership change; the
 * application never inserts, updates or deletes it.
 */
@Entity
@Immutable
@Table(name = "membership_register")
public class MembershipRegisterEntry {

    @Id
    private Long id;

    @Column(name = "association_id")
    private Long associationId;

    @Column(name = "user_association_id")
    private Long userAssociationId;

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "register_number")
    private Integer registerNumber;

    private String event;

    @Column(name = "from_status")
    private String fromStatus;

    @Column(name = "to_status")
    private String toStatus;

    @Column(name = "effective_date")
    @Convert(converter = LenientDates.DateConverter.class)
    private LocalDate effectiveDate;

    @Column(name = "exit_reason")
    private String exitReason;

    @Column(name = "last_name")
    private String lastName;

    @Column(name = "first_name")
    private String firstName;

    @Column(name = "tax_code")
    private String taxCode;

    @Column(name = "birth_date")
    @Convert(converter = LenientDates.DateConverter.class)
    private LocalDate birthDate;

    @Column(name = "card_number")
    private String cardNumber;

    private String note;

    @Column(name = "recorded_at")
    @Convert(converter = LenientDates.DateTimeConverter.class)
    private LocalDateTime recordedAt;

    public Long getId() { return id; }
    public Long getAssociationId() { return associationId; }
    public Long getUserAssociationId() { return userAssociationId; }
    public Long getUserId() { return userId; }
    public Integer getRegisterNumber() { return registerNumber; }
    public String getEvent() { return event; }
    public String getFromStatus() { return fromStatus; }
    public String getToStatus() { return toStatus; }
    public LocalDate getEffectiveDate() { return effectiveDate; }
    public String getExitReason() { return exitReason; }
    public String getLastName() { return lastName; }
    public String getFirstName() { return firstName; }
    public String getTaxCode() { return taxCode; }
    public LocalDate getBirthDate() { return birthDate; }
    public String getCardNumber() { return cardNumber; }
    public String getNote() { return note; }
    public LocalDateTime getRecordedAt() { return recordedAt; }
}
