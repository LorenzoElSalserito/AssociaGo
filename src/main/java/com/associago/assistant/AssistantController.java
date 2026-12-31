package com.associago.assistant;

import com.associago.assistant.dto.AssistantSettingsDTO;
import com.associago.assistant.dto.AssistantStatusDTO;
import com.associago.assistant.dto.AssistantTokenCreateDTO;
import com.associago.assistant.dto.AssistantTokenCreatedDTO;
import com.associago.security.CurrentAccount;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Settings › AI assistants: the switches (administrators) and each account's own tokens. */
@RestController
@RequestMapping("/api/v1/assistants")
public class AssistantController {

    private final AssistantAccess access;

    public AssistantController(AssistantAccess access) {
        this.access = access;
    }

    @GetMapping
    public AssistantStatusDTO status() {
        return access.status(CurrentAccount.required());
    }

    @PutMapping("/settings")
    public AssistantStatusDTO update(@Valid @RequestBody AssistantSettingsDTO dto) {
        return access.update(CurrentAccount.required(), dto);
    }

    @PostMapping("/tokens")
    @ResponseStatus(HttpStatus.CREATED)
    public AssistantTokenCreatedDTO create(@Valid @RequestBody AssistantTokenCreateDTO dto) {
        return access.create(CurrentAccount.required(), dto);
    }

    @DeleteMapping("/tokens/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void revoke(@PathVariable long id) {
        access.revoke(CurrentAccount.required(), id);
    }
}
