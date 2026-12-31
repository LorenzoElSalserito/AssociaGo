package com.associago.assistant.dto;

import com.associago.assistant.AssistantScope;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Set;

/** A new personal token: a name to recognize it, what it may do and how many days it lasts. */
public record AssistantTokenCreateDTO(@NotBlank @Size(max = 80) String name, @NotEmpty Set<@NotNull AssistantScope> scopes,
                                      @NotNull Integer days) {
}
