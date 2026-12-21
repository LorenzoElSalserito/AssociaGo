package com.associago.security;

import org.springframework.core.MethodParameter;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

/**
 * Argument Resolver per @CurrentUser annotation
 *
 * Risolve l'ID utente corrente dall'header HTTP "X-User-Id" (client desktop).
 * Non esiste un login OAuth2 (decisione dell'owner del 2026-12-17).
 *
 * @author Lorenzo DM
 * @since 0.2.0
 * @updated 0.3.1 - Aggiunto supporto header X-User-Id
 */
public class CurrentUserArgumentResolver implements HandlerMethodArgumentResolver {

    /**
     * Header HTTP per identificare l'utente corrente
     */
    public static final String USER_ID_HEADER = "X-User-Id";

    @Override
    public boolean supportsParameter(@NonNull MethodParameter parameter) {
        return parameter.hasParameterAnnotation(CurrentUser.class)
                && Long.class.isAssignableFrom(parameter.getParameterType());
    }

    @Override
    public Object resolveArgument(
            @NonNull MethodParameter parameter,
            ModelAndViewContainer mavContainer,
            @NonNull NativeWebRequest webRequest,
            WebDataBinderFactory binderFactory
    ) {
        String headerUserId = webRequest.getHeader(USER_ID_HEADER);
        if (headerUserId != null && !headerUserId.isBlank()) {
            try {
                return Long.parseLong(headerUserId.trim());
            } catch (NumberFormatException e) {
                // Malformed header: same answer as a missing one.
            }
        }
        throw new IllegalStateException("User not authenticated (AssociaGo). Send the '" + USER_ID_HEADER + "' header.");
    }
}
