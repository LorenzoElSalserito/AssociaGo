package com.associago.assistant.dto;

/** A token just created: the only time its value leaves the backend. */
public record AssistantTokenCreatedDTO(String token, AssistantTokenDTO details) {
}
