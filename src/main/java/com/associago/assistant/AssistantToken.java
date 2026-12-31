package com.associago.assistant;

import java.time.LocalDateTime;
import java.util.Set;

/** A personal token as it is stored: never its value, only the last characters to recognize it. Times are UTC. */
public record AssistantToken(long id, long accountId, String name, String hint, Set<AssistantScope> scopes,
                             LocalDateTime createdAt, LocalDateTime expiresAt, LocalDateTime lastUsedAt,
                             LocalDateTime revokedAt) {
}
