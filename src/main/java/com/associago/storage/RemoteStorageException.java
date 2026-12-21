package com.associago.storage;

/**
 * A remote storage failure with a stable code of the suite contract (unreachable, unauthorized, forbidden,
 * notWebdav, untrustedCertificate, certificateChanged, insecureHttp, quotaExceeded, timeout, verifyFailed),
 * plus the server certificate's fingerprint when TLS was refused.
 */
public class RemoteStorageException extends RuntimeException {

    private final String code;
    private final String fingerprint;

    public RemoteStorageException(String code) {
        this(code, null);
    }

    public RemoteStorageException(String code, String fingerprint) {
        super(code);
        this.code = code;
        this.fingerprint = fingerprint;
    }

    public String getCode() {
        return code;
    }

    public String getFingerprint() {
        return fingerprint;
    }
}
