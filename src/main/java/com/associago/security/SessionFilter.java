package com.associago.security;

import com.associago.security.access.AccessPolicy;
import com.associago.security.access.AccessPolicy.Area;
import com.associago.security.account.AccountPrincipal;
import com.associago.security.account.AccountSessions;
import com.associago.shared.i18n.Messages;
import com.associago.shared.tenant.AssociationScope;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.Collections;
import java.util.Enumeration;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Named accounts on every API request (B-15, TRD-SEC-004/009, B-08): the request carries the session of
 * a signed-in account in {@value AccountSessions#HEADER}; it may only work on that account's association
 * ({@code X-Association-Id} and {@code /associations/{id}} must name it, and the header is filled in when
 * missing); and the account's role must allow reading or changing the area of the path
 * ({@link AccessPolicy}). Sign-in, recovery and the creation of a first association stay open.
 */
public class SessionFilter extends OncePerRequestFilter {

    private final AccountSessions sessions;
    private final Messages messages;
    private final ObjectMapper objectMapper;

    public SessionFilter(AccountSessions sessions, Messages messages, ObjectMapper objectMapper) {
        this.sessions = sessions;
        this.messages = messages;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Optional<String> apiPath = AccessPolicy.apiPath(request.getRequestURI().substring(request.getContextPath().length()));
        if (HttpMethod.OPTIONS.matches(request.getMethod()) || apiPath.isEmpty()) {
            chain.doFilter(request, response);
            return;
        }
        String method = request.getMethod();
        Optional<Area> area = AccessPolicy.areaOf(apiPath.get(), method);
        if (area.isPresent() && (area.get() == Area.PUBLIC || area.get() == Area.MAIN_PROCESS || area.get() == Area.PEER
                || area.get() == Area.ASSISTANT)) {
            chain.doFilter(request, response);
            return;
        }
        Optional<AccountPrincipal> session = sessions.resolve(request.getHeader(AccountSessions.HEADER));
        if (session.isEmpty()) {
            refuse(response, request, HttpStatus.UNAUTHORIZED, "SESSION_REQUIRED", "auth.sessionRequired");
            return;
        }
        AccountPrincipal principal = session.get();
        HttpServletRequest scoped = request;
        if (principal.associationId() != null) {
            String header = request.getHeader(AssociationScope.HEADER);
            Optional<Long> inPath = AccessPolicy.pathAssociation(apiPath.get());
            if ((header != null && !header.isBlank() && !header.trim().equals(principal.associationId().toString()))
                    || (inPath.isPresent() && !inPath.get().equals(principal.associationId()))) {
                refuse(response, request, HttpStatus.FORBIDDEN, "OTHER_ASSOCIATION", "auth.otherAssociation");
                return;
            }
            if (header == null || header.isBlank()) {
                scoped = withAssociation(request, principal.associationId().toString());
            }
        }
        // A path no rule knows is left to the application, which answers 404: every real endpoint has an area
        // (AccessPolicyTests), so this only ever opens paths that do not exist.
        if (area.isPresent() && !area.get().allows(principal.role(), AccessPolicy.isWrite(method))) {
            refuse(response, request, HttpStatus.FORBIDDEN, "ROLE_FORBIDDEN", "auth.forbidden");
            return;
        }
        UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(principal, null,
                List.of(new SimpleGrantedAuthority("ROLE_" + principal.role().name())));
        SecurityContextHolder.getContext().setAuthentication(authentication);
        try {
            chain.doFilter(scoped, response);
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    private void refuse(HttpServletResponse response, HttpServletRequest request, HttpStatus status, String code,
                        String messageKey) throws IOException {
        refuse(objectMapper, response, request, status, code, messages.get(messageKey));
    }

    /** The error body of a request refused before it reaches a controller. */
    static void refuse(ObjectMapper objectMapper, HttpServletResponse response, HttpServletRequest request,
                       HttpStatus status, String code, String message) throws IOException {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("code", code);
        body.put("message", message);
        body.put("path", request.getRequestURI());
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getOutputStream(), body);
    }

    static HttpServletRequest withAssociation(HttpServletRequest request, String associationId) {
        return new HttpServletRequestWrapper(request) {
            @Override
            public String getHeader(String name) {
                return AssociationScope.HEADER.equalsIgnoreCase(name) ? associationId : super.getHeader(name);
            }

            @Override
            public Enumeration<String> getHeaders(String name) {
                return AssociationScope.HEADER.equalsIgnoreCase(name)
                        ? Collections.enumeration(List.of(associationId)) : super.getHeaders(name);
            }

            @Override
            public Enumeration<String> getHeaderNames() {
                List<String> names = Collections.list(super.getHeaderNames());
                names.add(AssociationScope.HEADER);
                return Collections.enumeration(names);
            }
        };
    }
}
