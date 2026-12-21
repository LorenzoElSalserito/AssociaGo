package com.associago.shared.tenant;

/** A row of another association was read or written: answered as 404 (S-05). */
public class ForeignAssociationException extends RuntimeException {
    public ForeignAssociationException() {
        super("Not found in the active association");
    }
}
