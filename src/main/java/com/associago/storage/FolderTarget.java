package com.associago.storage;

import java.io.IOException;
import java.nio.file.AccessDeniedException;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.FileSystemException;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * The synced cloud folder provider (contract point 12): a local folder kept in sync by a cloud's desktop
 * client (Google Drive, OneDrive, Dropbox, iCloud Drive…). The app only writes local files; the client
 * sends them to the cloud. No credentials and no provider API.
 */
final class FolderTarget implements RemoteTarget {

    private final Path root;

    FolderTarget(Path root) {
        this.root = root.toAbsolutePath().normalize();
    }

    @Override
    public boolean rootExists() {
        return Files.isDirectory(root);
    }

    @Override
    public void mkdir(List<String> folder) {
        Path path = resolve(folder);
        if (Files.isDirectory(path)) {
            return;
        }
        run(() -> Files.createDirectory(path));
    }

    @Override
    public List<Entry> list(List<String> folder) {
        Path path = resolve(folder);
        if (!Files.isDirectory(path)) {
            return List.of();
        }
        List<Entry> entries = new ArrayList<>();
        run(() -> {
            try (Stream<Path> children = Files.list(path)) {
                for (Path child : children.toList()) {
                    boolean directory = Files.isDirectory(child);
                    entries.add(new Entry(child.getFileName().toString(), directory, directory ? null : Files.size(child)));
                }
            }
            return null;
        });
        return entries;
    }

    @Override
    public void write(List<String> file, Content content) {
        Path target = resolve(file);
        run(() -> content.file() != null
                ? Files.copy(content.file(), target, StandardCopyOption.REPLACE_EXISTING)
                : Files.write(target, content.bytes()));
    }

    @Override
    public boolean move(List<String> from, List<String> to) {
        Path target = resolve(to);
        if (Files.exists(target)) {
            return false;
        }
        try {
            // No REPLACE_EXISTING: a name that appeared meanwhile is never overwritten.
            Files.move(resolve(from), target);
            return true;
        } catch (FileAlreadyExistsException e) {
            return false;
        } catch (IOException e) {
            throw translate(e);
        }
    }

    @Override
    public Optional<Long> length(List<String> file) {
        Path path = resolve(file);
        if (!Files.isRegularFile(path)) {
            return Optional.empty();
        }
        return Optional.of(run(() -> Files.size(path)));
    }

    @Override
    public void delete(List<String> file) {
        Path path = resolve(file);
        run(() -> Files.deleteIfExists(path));
    }

    /** A path below the root; segments never climb out of it. */
    private Path resolve(List<String> segments) {
        Path path = root;
        for (String segment : segments) {
            path = path.resolve(segment);
        }
        Path normalized = path.normalize();
        if (!normalized.startsWith(root)) {
            throw new RemoteStorageException("forbidden");
        }
        return normalized;
    }

    private interface Io<T> {
        T call() throws IOException;
    }

    private static <T> T run(Io<T> action) {
        try {
            return action.call();
        } catch (IOException e) {
            throw translate(e);
        }
    }

    static RemoteStorageException translate(IOException error) {
        if (error instanceof AccessDeniedException) {
            return new RemoteStorageException("forbidden");
        }
        if (error instanceof NoSuchFileException) {
            return new RemoteStorageException("unreachable");
        }
        String reason = error instanceof FileSystemException system && system.getReason() != null
                ? system.getReason() : String.valueOf(error.getMessage());
        String lower = reason.toLowerCase(Locale.ROOT);
        if (lower.contains("no space") || lower.contains("disk full") || lower.contains("quota")) {
            return new RemoteStorageException("quotaExceeded");
        }
        if (lower.contains("read-only") || lower.contains("permission")) {
            return new RemoteStorageException("forbidden");
        }
        return new RemoteStorageException("unreachable");
    }
}
