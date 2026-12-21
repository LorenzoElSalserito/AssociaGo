package com.associago.storage;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpsConfigurator;
import com.sun.net.httpserver.HttpsServer;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyStore;
import java.security.cert.X509Certificate;
import java.util.Base64;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.concurrent.ConcurrentHashMap;
import javax.net.ssl.KeyManagerFactory;
import javax.net.ssl.SSLContext;

/**
 * A small in-memory WebDAV server for the tests (PROPFIND, MKCOL, PUT, MOVE, DELETE, GET), with Basic
 * authentication, optionally over TLS with a self-signed certificate made by the JDK's keytool.
 */
final class FakeWebDavServer implements AutoCloseable {

    final Map<String, byte[]> files = new ConcurrentHashMap<>();
    final Set<String> folders = ConcurrentHashMap.newKeySet();
    final Map<String, String> checksums = new ConcurrentHashMap<>();
    volatile int forcedStatus;
    volatile boolean plainWebsite;
    private final HttpServer server;
    private final String authorization;
    private X509Certificate certificate;

    FakeWebDavServer(String user, String password, Path tlsFolder) throws Exception {
        this.authorization = "Basic " + Base64.getEncoder().encodeToString((user + ":" + password).getBytes(StandardCharsets.UTF_8));
        InetSocketAddress address = new InetSocketAddress("127.0.0.1", 0);
        if (tlsFolder == null) {
            server = HttpServer.create(address, 0);
        } else {
            HttpsServer https = HttpsServer.create(address, 0);
            https.setHttpsConfigurator(new HttpsConfigurator(tlsContext(tlsFolder)));
            server = https;
        }
        folders.add("/dav");
        server.createContext("/", this::handle);
        server.start();
    }

    String url() {
        String scheme = server instanceof HttpsServer ? "https" : "http";
        return scheme + "://127.0.0.1:" + server.getAddress().getPort() + "/dav/";
    }

    String fingerprint() {
        return PinningTrustManager.fingerprint(certificate);
    }

    /** Names directly inside a folder, e.g. children("/dav/Suite/AssociaGo/backups"). */
    Set<String> children(String folder) {
        Set<String> names = new TreeSet<>();
        String prefix = folder.endsWith("/") ? folder : folder + "/";
        for (String path : files.keySet()) {
            if (path.startsWith(prefix) && path.indexOf('/', prefix.length()) < 0) {
                names.add(path.substring(prefix.length()));
            }
        }
        for (String path : folders) {
            if (path.startsWith(prefix) && path.indexOf('/', prefix.length()) < 0) {
                names.add(path.substring(prefix.length()) + "/");
            }
        }
        return names;
    }

    @Override
    public void close() {
        server.stop(0);
    }

    private void handle(HttpExchange exchange) throws IOException {
        try (exchange; InputStream body = exchange.getRequestBody()) {
            byte[] content = body.readAllBytes();
            String path = path(exchange.getRequestURI());
            String method = exchange.getRequestMethod();
            if ("GET".equals(method) && path.endsWith("/status.php")) {
                send(exchange, 404, new byte[0]);
                return;
            }
            if (!authorization.equals(exchange.getRequestHeaders().getFirst("Authorization"))) {
                send(exchange, 401, new byte[0]);
                return;
            }
            if (forcedStatus != 0) {
                send(exchange, forcedStatus, new byte[0]);
                return;
            }
            if (plainWebsite) {
                send(exchange, 200, "<html></html>".getBytes(StandardCharsets.UTF_8));
                return;
            }
            switch (method) {
                case "PROPFIND" -> propfind(exchange, path);
                case "MKCOL" -> send(exchange, folders.add(path) ? 201 : 405, new byte[0]);
                case "PUT" -> {
                    if (!folders.contains(parent(path))) {
                        send(exchange, 409, new byte[0]);
                        return;
                    }
                    files.put(path, content);
                    String checksum = exchange.getRequestHeaders().getFirst("OC-Checksum");
                    if (checksum != null) {
                        checksums.put(path, checksum);
                    }
                    send(exchange, 201, new byte[0]);
                }
                case "MOVE" -> move(exchange, path);
                case "DELETE" -> send(exchange, files.remove(path) != null || folders.remove(path) ? 204 : 404, new byte[0]);
                default -> send(exchange, 405, new byte[0]);
            }
        }
    }

    private void move(HttpExchange exchange, String path) throws IOException {
        String target = path(URI.create(exchange.getRequestHeaders().getFirst("Destination")));
        if (files.containsKey(target) && "F".equals(exchange.getRequestHeaders().getFirst("Overwrite"))) {
            send(exchange, 412, new byte[0]);
            return;
        }
        byte[] data = files.remove(path);
        if (data == null) {
            send(exchange, 404, new byte[0]);
            return;
        }
        files.put(target, data);
        String checksum = checksums.remove(path);
        if (checksum != null) {
            checksums.put(target, checksum);
        }
        send(exchange, 201, new byte[0]);
    }

    private void propfind(HttpExchange exchange, String path) throws IOException {
        boolean folder = folders.contains(path);
        if (!folder && !files.containsKey(path)) {
            send(exchange, 404, new byte[0]);
            return;
        }
        Map<String, Long> entries = new TreeMap<>();
        entries.put(path, folder ? null : (long) files.get(path).length);
        if (folder && "1".equals(exchange.getRequestHeaders().getFirst("Depth"))) {
            for (String child : children(path)) {
                String full = path + "/" + child.replace("/", "");
                entries.put(full, child.endsWith("/") ? null : (long) files.get(full).length);
            }
        }
        StringBuilder xml = new StringBuilder("<?xml version=\"1.0\"?><d:multistatus xmlns:d=\"DAV:\">");
        entries.forEach((entry, length) -> {
            boolean collection = length == null;
            xml.append("<d:response><d:href>").append(href(entry, collection)).append("</d:href><d:propstat><d:prop>")
                    .append(collection ? "<d:resourcetype><d:collection/></d:resourcetype>"
                            : "<d:resourcetype/><d:getcontentlength>" + length + "</d:getcontentlength>")
                    .append("</d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>");
        });
        xml.append("</d:multistatus>");
        send(exchange, 207, xml.toString().getBytes(StandardCharsets.UTF_8));
    }

    private static String href(String path, boolean collection) {
        StringBuilder encoded = new StringBuilder();
        for (String segment : path.substring(1).split("/")) {
            encoded.append('/').append(java.net.URLEncoder.encode(segment, StandardCharsets.UTF_8).replace("+", "%20"));
        }
        return encoded + (collection ? "/" : "");
    }

    private static String path(URI uri) {
        String path = URLDecoder.decode(uri.getRawPath().replace("+", "%2B"), StandardCharsets.UTF_8);
        return path.length() > 1 && path.endsWith("/") ? path.substring(0, path.length() - 1) : path;
    }

    private static String parent(String path) {
        return path.substring(0, path.lastIndexOf('/'));
    }

    private static void send(HttpExchange exchange, int status, byte[] body) throws IOException {
        exchange.sendResponseHeaders(status, body.length == 0 ? -1 : body.length);
        if (body.length > 0) {
            exchange.getResponseBody().write(body);
        }
    }

    private SSLContext tlsContext(Path folder) throws Exception {
        Path store = folder.resolve("webdav-test.p12");
        if (!Files.exists(store)) {
            String keytool = Path.of(System.getProperty("java.home"), "bin", "keytool").toString();
            Process process = new ProcessBuilder(keytool, "-genkeypair", "-keystore", store.toString(),
                    "-storetype", "PKCS12", "-storepass", "changeit", "-keypass", "changeit", "-alias", "webdav",
                    "-keyalg", "EC", "-groupname", "secp256r1", "-dname", "CN=localhost", "-validity", "2",
                    "-ext", "SAN=ip:127.0.0.1,dns:localhost").redirectErrorStream(true).start();
            process.getInputStream().readAllBytes();
            if (process.waitFor() != 0) {
                throw new IllegalStateException("keytool failed");
            }
        }
        KeyStore keys = KeyStore.getInstance("PKCS12");
        try (InputStream in = Files.newInputStream(store)) {
            keys.load(in, "changeit".toCharArray());
        }
        certificate = (X509Certificate) keys.getCertificate("webdav");
        KeyManagerFactory managers = KeyManagerFactory.getInstance(KeyManagerFactory.getDefaultAlgorithm());
        managers.init(keys, "changeit".toCharArray());
        SSLContext context = SSLContext.getInstance("TLS");
        context.init(managers.getKeyManagers(), null, null);
        return context;
    }
}
