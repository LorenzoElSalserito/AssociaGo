package com.associago.storage;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.ConnectException;
import java.net.InetAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.net.UnknownHostException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import javax.net.ssl.SSLContext;
import javax.net.ssl.SSLException;
import javax.net.ssl.TrustManager;
import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

/**
 * A plain WebDAV client (RFC 4918: PROPFIND, MKCOL, PUT, MOVE, DELETE) on the JDK HTTP client, as the suite
 * contract asks: Basic authentication sent only to the configured server (redirects are not followed),
 * optional pin of a self-signed certificate, plain http only towards loopback or private addresses.
 */
final class WebDavClient {

    static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(10);
    static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(120);
    private static final String DAV = "DAV:";
    private static final String PROPFIND_BODY = "<?xml version=\"1.0\" encoding=\"utf-8\"?>"
            + "<d:propfind xmlns:d=\"DAV:\"><d:prop><d:getcontentlength/><d:resourcetype/></d:prop></d:propfind>";

    /** One entry of a PROPFIND answer: its decoded name, whether it is a folder and its size. */
    record Entry(String name, boolean collection, Long length) {
    }

    private final URI root;
    private final String authorization;
    private final HttpClient http;
    private final PinningTrustManager trust;
    private final Duration requestTimeout;

    WebDavClient(String url, String username, String password, String pin) {
        this(url, username, password, pin, REQUEST_TIMEOUT);
    }

    WebDavClient(String url, String username, String password, String pin, Duration requestTimeout) {
        this.root = root(url);
        requireSafeScheme(root);
        this.requestTimeout = requestTimeout;
        this.authorization = "Basic " + Base64.getEncoder().encodeToString(
                ((username == null ? "" : username) + ":" + (password == null ? "" : password)).getBytes(StandardCharsets.UTF_8));
        HttpClient.Builder builder = HttpClient.newBuilder()
                .connectTimeout(CONNECT_TIMEOUT)
                .followRedirects(HttpClient.Redirect.NEVER)
                .version(HttpClient.Version.HTTP_1_1);
        if ("https".equals(root.getScheme())) {
            trust = new PinningTrustManager(pin);
            try {
                SSLContext context = SSLContext.getInstance("TLS");
                context.init(null, new TrustManager[]{trust}, null);
                builder.sslContext(context);
            } catch (GeneralSecurityException e) {
                throw new IllegalStateException(e);
            }
        } else {
            trust = null;
        }
        this.http = builder.build();
    }

    URI root() {
        return root;
    }

    /** The certificate the server showed in the last TLS handshake, or null over http. */
    String seenFingerprint() {
        return trust == null ? null : trust.seenFingerprint();
    }

    /** The address of a path below the root; each segment is encoded, a folder ends with a slash. */
    URI resolve(List<String> segments, boolean collection) {
        StringBuilder path = new StringBuilder(root.toString());
        for (int i = 0; i < segments.size(); i++) {
            path.append(URLEncoder.encode(segments.get(i), StandardCharsets.UTF_8).replace("+", "%20"));
            if (i < segments.size() - 1 || collection) {
                path.append('/');
            }
        }
        return URI.create(path.toString());
    }

    /** PROPFIND status of an address, Depth 0: 207 when it exists, 404 when it does not. */
    int exists(URI uri) {
        return send(propfind(uri, 0), HttpResponse.BodyHandlers.discarding()).statusCode();
    }

    /** The children of a folder (Depth 1), without the folder itself. */
    List<Entry> list(URI folder) {
        HttpResponse<byte[]> response = send(propfind(folder, 1), HttpResponse.BodyHandlers.ofByteArray());
        if (response.statusCode() == 404) {
            return List.of();
        }
        expectMultiStatus(response.statusCode());
        List<Entry> entries = parse(response.body());
        String self = decodedPath(folder);
        return entries.stream().filter(entry -> !entry.name().equals(self)).map(entry -> new Entry(
                lastSegment(entry.name()), entry.collection(), entry.length())).toList();
    }

    /** Size of a file, from PROPFIND Depth 0. */
    Optional<Long> length(URI file) {
        HttpResponse<byte[]> response = send(propfind(file, 0), HttpResponse.BodyHandlers.ofByteArray());
        if (response.statusCode() == 404) {
            return Optional.empty();
        }
        expectMultiStatus(response.statusCode());
        return parse(response.body()).stream().map(Entry::length).filter(java.util.Objects::nonNull).findFirst();
    }

    /** Creates a folder; one that already exists (405) is fine. */
    void mkcol(URI folder) {
        int status = send(request(folder).method("MKCOL", HttpRequest.BodyPublishers.noBody()).build(),
                HttpResponse.BodyHandlers.discarding()).statusCode();
        if (status != 201 && status != 405) {
            fail(status);
        }
    }

    /** Uploads a file, with its SHA-256 for servers that keep checksums (Nextcloud). */
    void put(URI file, HttpRequest.BodyPublisher body, String sha256) {
        HttpRequest.Builder builder = request(file).header("Content-Type", "application/octet-stream")
                .PUT(body);
        if (sha256 != null) {
            builder.header("OC-Checksum", "SHA256:" + sha256);
        }
        int status = send(builder.build(), HttpResponse.BodyHandlers.discarding()).statusCode();
        if (status != 200 && status != 201 && status != 204) {
            fail(status);
        }
    }

    /** Renames without overwriting: true when moved, false when the target already exists (412). */
    boolean move(URI from, URI to) {
        int status = send(request(from).method("MOVE", HttpRequest.BodyPublishers.noBody())
                .header("Destination", to.toString()).header("Overwrite", "F").build(),
                HttpResponse.BodyHandlers.discarding()).statusCode();
        if (status == 412) {
            return false;
        }
        if (status != 201 && status != 204) {
            fail(status);
        }
        return true;
    }

    /** Deletes a file; one already gone (404) is fine. */
    void delete(URI file) {
        int status = send(request(file).DELETE().build(), HttpResponse.BodyHandlers.discarding()).statusCode();
        if (status != 200 && status != 204 && status != 404) {
            fail(status);
        }
    }

    /** A plain GET, used only to recognise a Nextcloud server from its status page. */
    Optional<String> get(URI uri) {
        HttpRequest request = HttpRequest.newBuilder(uri).timeout(requestTimeout).GET().build();
        HttpResponse<String> response = send(request, HttpResponse.BodyHandlers.ofString());
        return response.statusCode() == 200 ? Optional.ofNullable(response.body()) : Optional.empty();
    }

    private HttpRequest.Builder request(URI uri) {
        return HttpRequest.newBuilder(uri).timeout(requestTimeout).header("Authorization", authorization);
    }

    private HttpRequest propfind(URI uri, int depth) {
        return request(uri).header("Depth", Integer.toString(depth))
                .header("Content-Type", "application/xml; charset=utf-8")
                .method("PROPFIND", HttpRequest.BodyPublishers.ofString(PROPFIND_BODY)).build();
    }

    private <T> HttpResponse<T> send(HttpRequest request, HttpResponse.BodyHandler<T> handler) {
        HttpResponse<T> response;
        try {
            response = http.send(request, handler);
        } catch (HttpTimeoutException e) {
            throw new RemoteStorageException("timeout");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new RemoteStorageException("unreachable");
        } catch (IOException e) {
            throw translate(e);
        }
        int status = response.statusCode();
        if (status == 401 || status == 403 || status == 507) {
            fail(status);
        }
        return response;
    }

    private RemoteStorageException translate(IOException error) {
        for (Throwable cause = error; cause != null; cause = cause.getCause()) {
            if (cause instanceof SSLException) {
                String seen = seenFingerprint();
                boolean changed = trust != null && trust.pinned() && seen != null;
                return new RemoteStorageException(changed ? "certificateChanged" : "untrustedCertificate", seen);
            }
            if (cause instanceof HttpTimeoutException) {
                return new RemoteStorageException("timeout");
            }
            if (cause instanceof ConnectException || cause instanceof UnknownHostException) {
                return new RemoteStorageException("unreachable");
            }
        }
        return new RemoteStorageException("unreachable");
    }

    private static void expectMultiStatus(int status) {
        if (status != 207) {
            fail(status);
        }
    }

    static void fail(int status) {
        throw new RemoteStorageException(switch (status) {
            case 401 -> "unauthorized";
            case 403 -> "forbidden";
            case 507 -> "quotaExceeded";
            default -> "notWebdav";
        });
    }

    /** Parses a 207 Multi-Status answer: the decoded path of every entry, folder or not, and its size. */
    static List<Entry> parse(byte[] body) {
        try {
            DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
            factory.setNamespaceAware(true);
            factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            factory.setXIncludeAware(false);
            factory.setExpandEntityReferences(false);
            NodeList responses = factory.newDocumentBuilder().parse(new ByteArrayInputStream(body))
                    .getElementsByTagNameNS(DAV, "response");
            List<Entry> entries = new ArrayList<>();
            for (int i = 0; i < responses.getLength(); i++) {
                Element response = (Element) responses.item(i);
                String href = text(response, "href");
                if (href == null) {
                    continue;
                }
                boolean collection = response.getElementsByTagNameNS(DAV, "collection").getLength() > 0;
                String length = text(response, "getcontentlength");
                entries.add(new Entry(hrefPath(href.trim()), collection,
                        length == null || length.isBlank() ? null : Long.valueOf(length.trim())));
            }
            return entries;
        } catch (Exception e) {
            throw new RemoteStorageException("notWebdav");
        }
    }

    private static String text(Element parent, String name) {
        NodeList nodes = parent.getElementsByTagNameNS(DAV, name);
        return nodes.getLength() == 0 ? null : nodes.item(0).getTextContent();
    }

    // Some servers leave spaces unencoded in href: read those as they are.
    private static String hrefPath(String href) {
        try {
            return decodedPath(URI.create(href));
        } catch (IllegalArgumentException e) {
            String path = href.replaceFirst("^[a-zA-Z][a-zA-Z0-9+.-]*://[^/]*", "");
            return path.endsWith("/") ? path.substring(0, path.length() - 1) : path;
        }
    }

    /** The decoded path of an address, without a trailing slash, for comparing hrefs. */
    private static String decodedPath(URI uri) {
        String raw = uri.getRawPath() == null ? "" : uri.getRawPath();
        String path = URLDecoder.decode(raw.replace("+", "%2B"), StandardCharsets.UTF_8);
        return path.endsWith("/") ? path.substring(0, path.length() - 1) : path;
    }

    private static String lastSegment(String path) {
        return path.substring(path.lastIndexOf('/') + 1);
    }

    /** The root as given, with a trailing slash; only http and https. */
    static URI root(String url) {
        URI uri;
        try {
            uri = URI.create(url == null ? "" : url.trim());
        } catch (IllegalArgumentException e) {
            throw new RemoteStorageException("invalidUrl");
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!("https".equals(scheme) || "http".equals(scheme)) || uri.getHost() == null
                || uri.getRawUserInfo() != null || uri.getRawQuery() != null || uri.getRawFragment() != null) {
            throw new RemoteStorageException("invalidUrl");
        }
        String text = uri.toString();
        return URI.create(text.endsWith("/") ? text : text + "/");
    }

    /** Plain http only towards this computer or the local network (suite contract §2). */
    static void requireSafeScheme(URI uri) {
        if ("https".equalsIgnoreCase(uri.getScheme())) {
            return;
        }
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if (host.equals("localhost") || host.endsWith(".local")) {
            return;
        }
        try {
            for (InetAddress address : InetAddress.getAllByName(host)) {
                if (!privateAddress(address)) {
                    throw new RemoteStorageException("insecureHttp");
                }
            }
        } catch (UnknownHostException e) {
            throw new RemoteStorageException("unreachable");
        }
    }

    static boolean privateAddress(InetAddress address) {
        if (address.isLoopbackAddress() || address.isSiteLocalAddress() || address.isLinkLocalAddress()) {
            return true;
        }
        byte[] bytes = address.getAddress();
        return bytes.length == 16 && (bytes[0] & 0xfe) == 0xfc;
    }
}
