package com.associago.storage;

import java.io.FileNotFoundException;
import java.net.http.HttpRequest;
import java.util.List;
import java.util.Optional;

/** The WebDAV provider of the contract (points 1-11). */
final class WebDavTarget implements RemoteTarget {

    private final WebDavClient client;

    WebDavTarget(WebDavClient client) {
        this.client = client;
    }

    WebDavClient client() {
        return client;
    }

    @Override
    public boolean rootExists() {
        return client.exists(client.root()) == 207;
    }

    @Override
    public void mkdir(List<String> folder) {
        client.mkcol(client.resolve(folder, true));
    }

    @Override
    public List<Entry> list(List<String> folder) {
        return client.list(client.resolve(folder, true)).stream()
                .map(entry -> new Entry(entry.name(), entry.collection(), entry.length())).toList();
    }

    @Override
    public void write(List<String> file, Content content) {
        HttpRequest.BodyPublisher body;
        if (content.file() != null) {
            try {
                body = HttpRequest.BodyPublishers.ofFile(content.file());
            } catch (FileNotFoundException e) {
                throw new RemoteStorageException("verifyFailed");
            }
        } else {
            body = HttpRequest.BodyPublishers.ofByteArray(content.bytes());
        }
        client.put(client.resolve(file, false), body, content.sha256());
    }

    @Override
    public boolean move(List<String> from, List<String> to) {
        return client.move(client.resolve(from, false), client.resolve(to, false));
    }

    @Override
    public Optional<Long> length(List<String> file) {
        return client.length(client.resolve(file, false));
    }

    @Override
    public void delete(List<String> file) {
        client.delete(client.resolve(file, false));
    }

    @Override
    public String seenFingerprint() {
        return client.seenFingerprint();
    }
}
