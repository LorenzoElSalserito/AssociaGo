package com.associago.security;

import com.associago.shared.i18n.Messages;
import com.associago.suite.SuiteTokenFilter;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Desktop profile: every API call must carry the per-launch token (ADR-014).
 * Open: the readiness probe {@code /actuator/health} and CORS preflights,
 * which browsers send without custom headers.
 */
public class ApiTokenFilter extends OncePerRequestFilter {

    private final ApiTokenService tokens;
    private final Messages messages;
    private final ObjectMapper objectMapper;

    public ApiTokenFilter(ApiTokenService tokens, Messages messages, ObjectMapper objectMapper) {
        this.tokens = tokens;
        this.messages = messages;
        this.objectMapper = objectMapper;
    }

    static boolean requiresToken(HttpServletRequest request) {
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return false;
        }
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (path.equals("/actuator/health") || path.startsWith("/actuator/health/")) {
            return false;
        }
        // The suite API answers the paired app, which has its own token (SuiteTokenFilter), not this one.
        // The same holds for the local API of the AI assistants and their personal tokens (LocalApiFilter).
        if (path.startsWith(SuiteTokenFilter.PREFIX) || path.startsWith(LocalApiFilter.PREFIX)) {
            return false;
        }
        return path.startsWith("/api/") || path.equals("/api") || path.startsWith("/actuator");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!requiresToken(request) || tokens.matches(request.getHeader(ApiTokenService.HEADER))) {
            chain.doFilter(request, response);
            return;
        }
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", HttpStatus.UNAUTHORIZED.value());
        body.put("error", HttpStatus.UNAUTHORIZED.getReasonPhrase());
        // B-15: tells the app this 401 is about the launch token (read it again), not about the session.
        body.put("code", "API_TOKEN");
        body.put("message", messages.get("error.unauthorized"));
        body.put("path", request.getRequestURI());
        response.setStatus(HttpStatus.UNAUTHORIZED.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getOutputStream(), body);
    }
}
