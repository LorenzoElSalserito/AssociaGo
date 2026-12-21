package com.associago.communication;

/**
 * Why a communication is sent, which decides who may receive it (TRD-COM-005).
 * INSTITUTIONAL: notices about membership and the life of the association (convocations, dues, deadlines),
 * sent to every member. INFORMATIONAL: newsletters and promotion, sent only to people with a valid
 * {@link com.associago.member.ConsentType#COMMUNICATIONS_EMAIL} consent.
 */
public enum CommunicationPurpose {
    INSTITUTIONAL,
    INFORMATIONAL;

    /** The purpose named by value; INSTITUTIONAL when none is given, null when value is not a purpose. */
    public static CommunicationPurpose of(String value) {
        if (value == null || value.isBlank()) {
            return INSTITUTIONAL;
        }
        for (CommunicationPurpose purpose : values()) {
            if (purpose.name().equalsIgnoreCase(value.trim())) {
                return purpose;
            }
        }
        return null;
    }
}
