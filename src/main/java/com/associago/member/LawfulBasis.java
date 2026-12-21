package com.associago.member;

/** The legal grounds of a processing, as listed in article 6(1) of the GDPR (DAT-032). */
public enum LawfulBasis {
    CONSENT,
    CONTRACT,
    LEGAL_OBLIGATION,
    VITAL_INTERESTS,
    PUBLIC_TASK,
    LEGITIMATE_INTERESTS;

    /** The basis named by value, or null when value is not one of them. */
    public static LawfulBasis of(String value) {
        if (value == null) {
            return null;
        }
        for (LawfulBasis basis : values()) {
            if (basis.name().equalsIgnoreCase(value.trim())) {
                return basis;
            }
        }
        return null;
    }
}
