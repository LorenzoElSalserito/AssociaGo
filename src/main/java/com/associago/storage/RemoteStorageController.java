package com.associago.storage;

import java.io.IOException;
import java.util.List;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Settings of the installation's WebDAV server: view without password, connection test, save, forget. */
@RestController
@RequestMapping("/api/v1/storage/remote")
public class RemoteStorageController {

    private final RemoteStorageService service;

    public RemoteStorageController(RemoteStorageService service) {
        this.service = service;
    }

    @GetMapping
    public RemoteStorageService.View view() {
        return service.view();
    }

    /** Folders synced by a cloud client on this computer, to propose for the synced-folder provider. */
    @GetMapping("/folders")
    public List<SyncedFolders.Suggestion> folders() {
        return SyncedFolders.find();
    }

    @PostMapping("/test")
    public RemoteStorageService.TestResult test(@RequestBody RemoteStorageService.Settings settings) {
        return service.test(settings);
    }

    @PutMapping
    public RemoteStorageService.View save(@RequestBody RemoteStorageService.Settings settings) throws IOException {
        return service.save(settings);
    }

    @DeleteMapping
    public RemoteStorageService.View remove() throws IOException {
        return service.remove();
    }
}
