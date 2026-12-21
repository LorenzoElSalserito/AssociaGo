package com.associago.suite;

/** A refusal of the suite API: HTTP status, stable code for the other app, message key for people. */
public class SuiteException extends RuntimeException {

    private final int status;
    private final String code;
    private final String messageKey;

    public SuiteException(int status, String code, String messageKey) {
        super(code);
        this.status = status;
        this.code = code;
        this.messageKey = messageKey;
    }

    public int status() {
        return status;
    }

    public String code() {
        return code;
    }

    public String messageKey() {
        return messageKey;
    }
}
