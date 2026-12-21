package com.associago.suite;

import com.associago.shared.i18n.Messages;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Guards {@code /api/suite/v1/**}: only the paired app, with {@code Authorization: Suite <token>}. The pairing
 * call itself is the one exception (it carries the one-time code instead). The per-launch token and the account
 * session do not apply here: the other app has neither.
 */
public class SuiteTokenFilter extends OncePerRequestFilter {

    /** Request attribute holding the {@link SuitePeer} that called. */
    public static final String PEER = SuiteTokenFilter.class.getName() + ".peer";
    public static final String PREFIX = "/api" + SuiteAddress.PATH.substring("/api".length()) + "/";
    private static final String SCHEME = "Suite ";

    private final SuitePeers peers;
    private final Messages messages;
    private final ObjectMapper objectMapper;

    public SuiteTokenFilter(SuitePeers peers, Messages messages, ObjectMapper objectMapper) {
        this.peers = peers;
        this.messages = messages;
        this.objectMapper = objectMapper;
    }

    /** True for the suite API, which the other filters leave to this one. */
    public static boolean isSuitePath(HttpServletRequest request) {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        return path.startsWith(PREFIX);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !isSuitePath(request) || HttpMethod.OPTIONS.matches(request.getMethod());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        if (path.equals(PREFIX + "pair") && HttpMethod.POST.matches(request.getMethod())) {
            chain.doFilter(request, response);
            return;
        }
        String header = request.getHeader("Authorization");
        Optional<SuitePeer> peer = header != null && header.startsWith(SCHEME)
                ? peers.byInboundToken(header.substring(SCHEME.length())) : Optional.empty();
        // On the local network only a pairing made there counts (contract INT2).
        if (SuiteLanPortFilter.fromLan(request)) {
            peer = peer.filter(SuitePeer::lan);
        }
        if (peer.isEmpty()) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("timestamp", Instant.now().toString());
            body.put("status", HttpServletResponse.SC_UNAUTHORIZED);
            body.put("code", "SUITE_TOKEN");
            body.put("message", messages.get("suite.tokenRefused"));
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding("UTF-8");
            objectMapper.writeValue(response.getOutputStream(), body);
            return;
        }
        peers.touch(peer.get().id(), LocalDateTime.now(ZoneOffset.UTC).withNano(0));
        request.setAttribute(PEER, peer.get());
        chain.doFilter(request, response);
    }
}
