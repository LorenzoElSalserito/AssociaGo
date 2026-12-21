package com.associago.shared.secret;

/** A stored secret that no available key can decrypt: the user has to enter it again. */
public class SecretUnavailableException extends RuntimeException {

    public SecretUnavailableException() {
        super("Secret cannot be decrypted with the available keys");
    }
}
