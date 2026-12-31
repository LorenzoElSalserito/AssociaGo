package com.associago.security;

import com.associago.assistant.AssistantCaller;
import com.associago.assistant.AssistantTokens;
import com.associago.assistant.LocalApiController;
import com.associago.shared.i18n.Messages;
import com.associago.shared.tenant.AssociationScope;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.InetAddress;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Guards {@code /api/local/v1/**}, the API of the AI assistants (ADR-020 §2): only from this computer, only with a
 * personal token ({@code Authorization: Bearer ago_...}). The per-launch token and the session do not apply here.
 * Where the association keeps assistants off, and for any other association, the API answers as if it did not exist.
 */
public class LocalApiFilter extends OncePerRequestFilter {

    static final String PREFIX = LocalApiController.PATH + "/";
    static final int REQUESTS_PER_MINUTE = 120;
    private static final String SCHEME = "Bearer ";
    private static final long MINUTE_MS = 60_000;

    private record Window(long startedAt, int requests) {
    }

    private final AssistantTokens tokens;
    private final Messages messages;
    private final ObjectMapper objectMapper;
    private final Map<Long, Window> windows = new ConcurrentHashMap<>();

    public LocalApiFilter(AssistantTokens tokens, Messages messages, ObjectMapper objectMapper) {
        this.tokens = tokens;
        this.messages = messages;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().substring(request.getContextPath().length()).startsWith(PREFIX);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!InetAddress.getByName(request.getRemoteAddr()).isLoopbackAddress()) {
            refuse(response, request, HttpStatus.NOT_FOUND, "error.notFound");
            return;
        }
        String header = request.getHeader("Authorization");
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC).withNano(0);
        Optional<AssistantCaller> found = header != null && header.startsWith(SCHEME)
                ? tokens.caller(header.substring(SCHEME.length()).trim(), now) : Optional.empty();
        if (found.isEmpty()) {
            refuse(response, request, HttpStatus.UNAUTHORIZED, "assistant.tokenRefused");
            return;
        }
        AssistantCaller caller = found.get();
        String associationId = caller.account().associationId().toString();
        String named = request.getHeader(AssociationScope.HEADER);
        if (!caller.enabled() || (named != null && !named.isBlank() && !named.trim().equals(associationId))) {
            refuse(response, request, HttpStatus.NOT_FOUND, "error.notFound");
            return;
        }
        long wait = secondsToWait(caller.tokenId(), System.currentTimeMillis());
        if (wait > 0) {
            response.setHeader("Retry-After", Long.toString(wait));
            refuse(response, request, HttpStatus.TOO_MANY_REQUESTS, "assistant.tooManyRequests", wait);
            return;
        }
        tokens.touch(caller.tokenId(), now);
        request.setAttribute(AssistantCaller.ATTRIBUTE, caller);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(caller.account(), null,
                List.of(new SimpleGrantedAuthority("ROLE_" + caller.account().role().name()))));
        try {
            chain.doFilter(SessionFilter.withAssociation(request, associationId), response);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    /** Counts a request of the token; 0 when it may go on, otherwise the seconds left in its minute. */
    long secondsToWait(long tokenId, long nowMs) {
        Window window = windows.compute(tokenId, (id, last) -> last == null || nowMs - last.startedAt() >= MINUTE_MS
                ? new Window(nowMs, 1) : new Window(last.startedAt(), last.requests() + 1));
        return window.requests() <= REQUESTS_PER_MINUTE ? 0
                : Math.max(1, (window.startedAt() + MINUTE_MS - nowMs + 999) / 1000);
    }

    private void refuse(HttpServletResponse response, HttpServletRequest request, HttpStatus status, String messageKey,
                        Object... args) throws IOException {
        SessionFilter.refuse(objectMapper, response, request, status, messageKey, messages.get(messageKey, args));
    }
}
