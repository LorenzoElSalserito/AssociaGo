package com.associago.shared.secret;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/** Keeps an entity field encrypted in the database (ADR-017); plain text from older versions still reads. */
@Converter
public class SecretAttributeConverter implements AttributeConverter<String, String> {

    @Override
    public String convertToDatabaseColumn(String attribute) {
        return SecretCipher.current().encrypt(attribute);
    }

    @Override
    public String convertToEntityAttribute(String column) {
        return SecretCipher.current().decryptOrNull(column, "entity field");
    }
}
