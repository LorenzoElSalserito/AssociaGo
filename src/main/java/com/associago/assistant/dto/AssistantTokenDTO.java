package com.associago.assistant.dto;

import com.associago.assistant.AssistantScope;
import com.associago.assistant.AssistantToken;
import java.time.LocalDateTime;
import java.util.Set;

/** A personal token as the app shows it; times are UTC. */
public record AssistantTokenDTO(long id, String name, String hint, Set<AssistantScope> scopes, LocalDateTime createdAt,
                                LocalDateTime expiresAt, LocalDateTime lastUsedAt) {

    public static AssistantTokenDTO of(AssistantToken token) {
        return new AssistantTokenDTO(token.id(), token.name(), token.hint(), token.scopes(), token.createdAt(),
                token.expiresAt(), token.lastUsedAt());
    }
}
