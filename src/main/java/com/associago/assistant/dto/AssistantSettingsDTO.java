package com.associago.assistant.dto;

import jakarta.validation.constraints.NotNull;

/** The administrator's two switches: assistants on, and data about people allowed. */
public record AssistantSettingsDTO(@NotNull Boolean enabled, @NotNull Boolean peopleAllowed) {
}
