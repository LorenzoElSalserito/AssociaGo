package com.associago.storage;

import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

/**
 * Where the copies go, as the suite contract sees it: a WebDAV server or a folder synced by a cloud client.
 * Paths are lists of segments below the target's root; failures are {@link RemoteStorageException} codes.
 */
interface RemoteTarget {

    /** A file's content: a local file or bytes in memory, with its SHA-256. */
    record Content(Path file, byte[] bytes, String sha256) {
    }

    /** One child of a folder. */
    record Entry(String name, boolean collection, Long length) {
    }

    /** True when the root itself exists and is a folder. */
    boolean rootExists();

    /** Creates one folder; one that exists already is fine. */
    void mkdir(List<String> folder);

    List<Entry> list(List<String> folder);

    void write(List<String> file, Content content);

    /** Renames without overwriting: false when the target name is taken. */
    boolean move(List<String> from, List<String> to);

    Optional<Long> length(List<String> file);

    /** Deletes a file; one already gone is fine. */
    void delete(List<String> file);

    /** The server certificate seen in the last TLS handshake, when there is one. */
    default String seenFingerprint() {
        return null;
    }
}
