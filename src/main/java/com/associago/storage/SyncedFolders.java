package com.associago.storage;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Stream;

/**
 * Folders kept in sync by a cloud's desktop client on this computer (suite contract point 13), proposed in
 * Settings: only those that exist. The user can always choose another folder.
 */
public final class SyncedFolders {

    /** A proposed folder and the name of its service, as shown to the user. */
    public record Suggestion(String path, String label) {
    }

    private static final Map<String, String> HOME_FOLDERS = new LinkedHashMap<>();

    static {
        HOME_FOLDERS.put("Dropbox", "Dropbox");
        HOME_FOLDERS.put("OneDrive", "OneDrive");
        HOME_FOLDERS.put("Google Drive", "Google Drive");
        HOME_FOLDERS.put("iCloudDrive", "iCloud Drive");
        HOME_FOLDERS.put("pCloudDrive", "pCloud Drive");
        HOME_FOLDERS.put("MEGA", "MEGA");
        HOME_FOLDERS.put("Nextcloud", "Nextcloud");
    }

    private SyncedFolders() {
    }

    static List<Suggestion> find() {
        return find(Path.of(System.getProperty("user.home")), System::getenv,
                System.getProperty("os.name", "").toLowerCase(Locale.ROOT), roots());
    }

    static List<Suggestion> find(Path home, Function<String, String> env, String os, List<Path> roots) {
        Map<Path, String> found = new LinkedHashMap<>();
        HOME_FOLDERS.forEach((name, label) -> add(found, home.resolve(name), label));
        if (os.contains("mac")) {
            add(found, home.resolve("Library/Mobile Documents/com~apple~CloudDocs"), "iCloud Drive");
            Path cloudStorage = home.resolve("Library/CloudStorage");
            for (Path child : children(cloudStorage)) {
                String name = child.getFileName().toString();
                Path myDrive = child.resolve("My Drive");
                add(found, name.startsWith("GoogleDrive") && Files.isDirectory(myDrive) ? myDrive : child, label(name));
            }
        }
        if (os.contains("win")) {
            for (String variable : List.of("OneDrive", "OneDriveCommercial", "OneDriveConsumer")) {
                String value = env.apply(variable);
                if (value != null && !value.isBlank()) {
                    add(found, Path.of(value), "OneDrive");
                }
            }
            for (Path child : children(home)) {
                if (child.getFileName().toString().startsWith("OneDrive")) {
                    add(found, child, "OneDrive");
                }
            }
            for (Path root : roots) {
                add(found, root.resolve("My Drive"), "Google Drive");
                add(found, root.resolve("Il mio Drive"), "Google Drive");
            }
        }
        List<Suggestion> result = new ArrayList<>();
        found.forEach((path, label) -> result.add(new Suggestion(path.toString(), label)));
        return result;
    }

    private static void add(Map<Path, String> found, Path path, String label) {
        if (Files.isDirectory(path)) {
            found.putIfAbsent(path.toAbsolutePath().normalize(), label);
        }
    }

    // macOS File Provider folders: GoogleDrive-<account>, OneDrive-<account>, Dropbox, Box-Box…
    private static String label(String name) {
        String lower = name.toLowerCase(Locale.ROOT);
        if (lower.startsWith("googledrive")) {
            return "Google Drive";
        }
        if (lower.startsWith("onedrive")) {
            return "OneDrive";
        }
        if (lower.startsWith("dropbox")) {
            return "Dropbox";
        }
        if (lower.startsWith("box")) {
            return "Box";
        }
        return name;
    }

    private static List<Path> children(Path folder) {
        if (!Files.isDirectory(folder)) {
            return List.of();
        }
        try (Stream<Path> children = Files.list(folder)) {
            return children.filter(Files::isDirectory).sorted().toList();
        } catch (IOException e) {
            return List.of();
        }
    }

    private static List<Path> roots() {
        List<Path> roots = new ArrayList<>();
        for (File root : File.listRoots()) {
            roots.add(root.toPath());
        }
        return roots;
    }
}
