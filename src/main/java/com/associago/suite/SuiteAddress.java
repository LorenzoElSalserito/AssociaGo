package com.associago.suite;

import com.associago.shared.i18n.LocalizedException;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;
import java.util.Set;

/**
 * The other app's suite address. On the same PC only (loopback, plain HTTP): the local network with TLS and a
 * pinned certificate fingerprint comes later (contract §3.3), so any other host is refused.
 */
final class SuiteAddress {

    private static final Set<String> LOOPBACK = Set.of("127.0.0.1", "localhost", "[::1]", "::1");
    static final String PATH = "/api/suite/v1";

    private SuiteAddress() {
    }

    /** The normalized base URL ({@code http://127.0.0.1:<port>/api/suite/v1}), or a localized error. */
    static String check(String raw) {
        if (raw == null || raw.isBlank() || raw.length() > 255) {
            throw new LocalizedException("suite.addressInvalid");
        }
        URI uri;
        try {
            uri = new URI(raw.trim());
        } catch (URISyntaxException e) {
            throw new LocalizedException("suite.addressInvalid");
        }
        String host = uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        if (!"http".equalsIgnoreCase(uri.getScheme()) || !LOOPBACK.contains(host) || uri.getPort() < 1
                || uri.getUserInfo() != null || uri.getQuery() != null || uri.getFragment() != null) {
            throw new LocalizedException("suite.addressNotLocal");
        }
        String path = uri.getPath() == null ? "" : uri.getPath().replaceAll("/+$", "");
        if (!path.isEmpty() && !PATH.equals(path)) {
            throw new LocalizedException("suite.addressInvalid");
        }
        return "http://" + uri.getHost() + ":" + uri.getPort() + PATH;
    }
}
