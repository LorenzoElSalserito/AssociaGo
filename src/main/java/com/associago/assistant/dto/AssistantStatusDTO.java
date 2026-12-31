package com.associago.assistant.dto;

import com.associago.assistant.AssistantScope;
import java.util.List;
import java.util.Set;

/**
 * Settings › AI assistants for the signed-in account: the association's switches, the scopes this role can give now
 * and the account's own active tokens.
 */
public record AssistantStatusDTO(boolean enabled, boolean peopleAllowed, boolean canManage, Set<AssistantScope> scopes,
                                 List<AssistantTokenDTO> tokens) {
}
