package com.associago.suite;

import com.associago.shared.i18n.LocalizedException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLEngine;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509ExtendedTrustManager;
import org.springframework.stereotype.Component;

/**
 * Calls to the other app's suite API. Short timeouts: the other app may be closed, and that is normal. On this
 * computer plain HTTP on loopback; on the local network (contract INT2) HTTPS with TLS 1.3 only, to a private address
 * resolved now, trusting nothing but the certificate whose fingerprint was pinned at pairing (no CA, no host name).
 */
@Component
public class SuitePeerClient {

    /** What the other app answered: the HTTP status and the JSON body (null when not JSON). */
    public record Reply(int status, JsonNode body) {

        public boolean ok() {
            return status >= 200 && status < 300;
        }
    }

    /** The other app could not be reached (closed, wrong address, timeout). */
    public static class UnreachableException extends RuntimeException {

        UnreachableException(String message, Throwable cause) {
            super(message, cause);
        }
    }

    /** The other app presented another certificate than the pinned one: nothing was sent. */
    public static class CertificateChangedException extends UnreachableException {

        CertificateChangedException(Throwable cause) {
            super("The other app presents another certificate", cause);
        }
    }

    private static final Duration CONNECT = Duration.ofSeconds(3);
    private static final Duration TIMEOUT = Duration.ofSeconds(10);
    private static final int MAX_BODY = 1 << 20;

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(CONNECT)
            .followRedirects(HttpClient.Redirect.NEVER).build();
    private final ObjectMapper json;
    private final SuiteLanAddresses lan;
    private final SuitePeers peers;

    public SuitePeerClient(ObjectMapper json, SuiteLanAddresses lan, SuitePeers peers) {
        this.json = json;
        this.lan = lan;
        this.peers = peers;
    }

    public Reply get(String baseUrl, String path, String token) {
        return send(baseUrl, null, path, token, "GET", null);
    }

    public Reply post(String baseUrl, String path, String token, Object body) {
        return send(baseUrl, null, path, token, "POST", body);
    }

    public Reply delete(String baseUrl, String path, String token) {
        return send(baseUrl, null, path, token, "DELETE", null);
    }

    /** A call to a paired app, at its address and, on the local network, to its pinned certificate. */
    public Reply get(SuitePeer peer, String path) {
        return toPeer(peer, path, "GET", null);
    }

    public Reply post(SuitePeer peer, String path, Object body) {
        return toPeer(peer, path, "POST", body);
    }

    public Reply delete(SuitePeer peer, String path) {
        return toPeer(peer, path, "DELETE", null);
    }

    /** A call to an address on this computer ({@code pinned} null) or on the local network to the certificate {@code pinned}. */
    public Reply send(String baseUrl, String pinned, String path, String token, String method, Object body) {
        if (pinned == null) {
            if (SuiteLanAddresses.isLan(baseUrl)) {
                throw new UnreachableException("An address on the local network needs a pinned certificate", null);
            }
            return exchange(http, URI.create(baseUrl + path), method, token, body, null);
        }
        URI address = URI.create(lan.require(baseUrl));
        InetAddress target = lan.resolve(address.getHost()).get(0);
        URI uri = URI.create("https://" + SuiteLanAddresses.host(SuiteLanAddresses.literal(target)) + ":" + address.getPort()
                + address.getRawPath() + path);
        Pinned trust = new Pinned(pinned);
        try (HttpClient pinnedHttp = HttpClient.newBuilder().connectTimeout(CONNECT).followRedirects(HttpClient.Redirect.NEVER)
                .sslContext(context(trust)).sslParameters(new SSLParameters(null, new String[] {SuiteLanConnector.TLS})).build()) {
            return exchange(pinnedHttp, uri, method, token, body, trust);
        }
    }

    /** The SHA-256 fingerprint of the certificate the app at this local-network address presents, read with TLS 1.3. */
    public String fingerprintAt(String baseUrl) {
        URI address = URI.create(lan.require(baseUrl));
        InetAddress target = lan.resolve(address.getHost()).get(0);
        Pinned seen = new Pinned(null);
        try (SSLSocket socket = (SSLSocket) context(seen).getSocketFactory().createSocket()) {
            socket.connect(new InetSocketAddress(target, address.getPort()), (int) CONNECT.toMillis());
            socket.setSoTimeout((int) TIMEOUT.toMillis());
            socket.setEnabledProtocols(new String[] {SuiteLanConnector.TLS});
            socket.startHandshake();
            return seen.fingerprint;
        } catch (IOException e) {
            throw new UnreachableException(e.getMessage(), e);
        }
    }

    private Reply toPeer(SuitePeer peer, String path, String method, Object body) {
        try {
            return send(peer.baseUrl(), peer.certFingerprint(), path, peer.outboundToken(), method, body);
        } catch (CertificateChangedException e) {
            peers.certificateChanged(peer.id(), LocalDateTime.now(ZoneOffset.UTC).withNano(0));
            throw e;
        } catch (LocalizedException e) {
            // A .local name that no longer resolves to a private address: as unreachable as a closed app.
            throw new UnreachableException(e.getCode(), e);
        }
    }

    private Reply exchange(HttpClient client, URI uri, String method, String token, Object body, Pinned trust) {
        try {
            HttpRequest.Builder request = HttpRequest.newBuilder(uri).timeout(TIMEOUT).header("Accept", "application/json")
                    .method(method, body == null ? HttpRequest.BodyPublishers.noBody()
                            : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body), StandardCharsets.UTF_8));
            if (body != null) {
                request.header("Content-Type", "application/json");
            }
            if (token != null) {
                request.header("Authorization", "Suite " + token);
            }
            HttpResponse<byte[]> response = client.send(request.build(), HttpResponse.BodyHandlers.ofByteArray());
            JsonNode parsed = null;
            byte[] bytes = response.body();
            if (bytes != null && bytes.length > 0 && bytes.length <= MAX_BODY) {
                try {
                    parsed = json.readTree(bytes);
                } catch (IOException notJson) {
                    parsed = null;
                }
            }
            return new Reply(response.statusCode(), parsed);
        } catch (IOException e) {
            if (trust != null && trust.mismatch) {
                throw new CertificateChangedException(e);
            }
            throw new UnreachableException(e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new UnreachableException("Interrupted", e);
        }
    }

    private static SSLContext context(Pinned trust) {
        try {
            SSLContext context = SSLContext.getInstance(SuiteLanConnector.TLS);
            context.init(null, new TrustManager[] {trust}, null);
            return context;
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * Trusts only the certificate with the pinned fingerprint; with none pinned it records the certificate seen. As an
     * extended trust manager it is not wrapped by the JDK, so no host name is checked: the fingerprint is the identity.
     */
    private static final class Pinned extends X509ExtendedTrustManager {

        private final String pinned;
        private volatile String fingerprint;
        private volatile boolean mismatch;

        Pinned(String pinned) {
            this.pinned = pinned;
        }

        private void check(X509Certificate[] chain) throws CertificateException {
            if (chain == null || chain.length == 0) {
                throw new CertificateException("No certificate");
            }
            fingerprint = SuiteCertificate.fingerprint(chain[0]);
            if (pinned != null && !pinned.equalsIgnoreCase(fingerprint)) {
                mismatch = true;
                throw new CertificateException("The certificate is not the one pinned at pairing");
            }
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType) throws CertificateException {
            check(chain);
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType, Socket socket) throws CertificateException {
            check(chain);
        }

        @Override
        public void checkServerTrusted(X509Certificate[] chain, String authType, SSLEngine engine) throws CertificateException {
            check(chain);
        }

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType) throws CertificateException {
            throw new CertificateException("Not a server");
        }

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType, Socket socket) throws CertificateException {
            throw new CertificateException("Not a server");
        }

        @Override
        public void checkClientTrusted(X509Certificate[] chain, String authType, SSLEngine engine) throws CertificateException {
            throw new CertificateException("Not a server");
        }

        @Override
        public X509Certificate[] getAcceptedIssuers() {
            return new X509Certificate[0];
        }
    }
}
