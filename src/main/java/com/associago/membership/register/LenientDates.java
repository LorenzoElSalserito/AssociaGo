package com.associago.membership.register;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;

/**
 * The members register must always be readable, whatever wrote its dates.
 * On SQLite, Hibernate stores a {@code LocalDate} as epoch milliseconds, the
 * triggers and older archives as text ({@code 2026-12-07} or
 * {@code 2026-12-07 00:00:00.000}); MariaDB returns its own DATE text. These
 * converters read all of them. The register is read-only, so writing back is
 * never used.
 */
public final class LenientDates {

    private LenientDates() {
    }

    public static LocalDate date(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String text = value.trim();
        if (isEpochMillis(text)) {
            return Instant.ofEpochMilli(Long.parseLong(text)).atZone(ZoneId.systemDefault()).toLocalDate();
        }
        return LocalDate.parse(text.substring(0, Math.min(10, text.length())));
    }

    public static LocalDateTime dateTime(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String text = value.trim();
        if (isEpochMillis(text)) {
            return LocalDateTime.ofInstant(Instant.ofEpochMilli(Long.parseLong(text)), ZoneOffset.UTC);
        }
        String iso = text.replace(' ', 'T');
        return iso.length() <= 10 ? LocalDate.parse(iso).atStartOfDay() : LocalDateTime.parse(iso);
    }

    /** Milliseconds since 1970 as SQLite stores them; dates before 1970 are negative (born in 1960, say). */
    private static boolean isEpochMillis(String text) {
        String digits = text.startsWith("-") ? text.substring(1) : text;
        return digits.length() > 8 && digits.chars().allMatch(Character::isDigit);
    }

    /** {@code LocalDate} column in any of the stored formats. */
    @Converter
    static final class DateConverter implements AttributeConverter<LocalDate, String> {
        @Override
        public String convertToDatabaseColumn(LocalDate attribute) {
            return attribute == null ? null : attribute.toString();
        }

        @Override
        public LocalDate convertToEntityAttribute(String dbData) {
            return date(dbData);
        }
    }

    /** {@code LocalDateTime} column (UTC) in any of the stored formats. */
    @Converter
    static final class DateTimeConverter implements AttributeConverter<LocalDateTime, String> {
        @Override
        public String convertToDatabaseColumn(LocalDateTime attribute) {
            return attribute == null ? null : attribute.toString();
        }

        @Override
        public LocalDateTime convertToEntityAttribute(String dbData) {
            return dateTime(dbData);
        }
    }
}
