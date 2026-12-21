package com.associago.member;

/**
 * What a person agrees to (TRD-MEM-005, DAT-032). Older records may hold other free-text values:
 * they are shown as they are and never match these types.
 */
public enum ConsentType {
    /** Processing of the person's data for membership, as described in the association's privacy notice. */
    PRIVACY,
    /** Newsletters and promotional or informational emails: the consent informational communications need. */
    COMMUNICATIONS_EMAIL,
    /** Photos and videos of the person in the association's publications. */
    IMAGES,
    /** Sharing the person's data with third parties (partners, federations, insurers). */
    THIRD_PARTIES;

    /** The type named by value, or null when value is not one of them. */
    public static ConsentType of(String value) {
        if (value == null) {
            return null;
        }
        for (ConsentType type : values()) {
            if (type.name().equalsIgnoreCase(value.trim())) {
                return type;
            }
        }
        return null;
    }
}
