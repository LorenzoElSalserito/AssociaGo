package com.associago.suite;

import com.associago.security.ApiTokenService;
import com.associago.security.CurrentUserArgumentResolver;
import com.associago.security.account.AccountSessions;
import com.associago.shared.tenant.AssociationScope;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Enumeration;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * The first filter of the chain, decided by the local port (contract INT2): on the connector of the local network only
 * {@code /api/suite/v1/**} exists, and {@code POST /pair} only while a code shown here is open; everything else is 404
 * {@code SUITE_NOT_FOUND} before security, tokens or the user are looked at. A user header, a session or app token, an
 * association header or a cookie sent there opens nothing: the request goes on without them.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class SuiteLanPortFilter extends OncePerRequestFilter {

    /** Set on a request that came through the local network. */
    public static final String LAN = SuiteLanPortFilter.class.getName() + ".lan";
    private static final Set<String> HIDDEN = Set.of(CurrentUserArgumentResolver.USER_ID_HEADER, AccountSessions.HEADER,
            ApiTokenService.HEADER, AssociationScope.HEADER, "Cookie").stream()
            .map(name -> name.toLowerCase(Locale.ROOT)).collect(Collectors.toUnmodifiableSet());

    private final SuiteLanConnector connector;
    private final SuitePairingService pairing;

    public SuiteLanPortFilter(SuiteLanConnector connector, SuitePairingService pairing) {
        this.connector = connector;
        this.pairing = pairing;
    }

    /** True for a request that came through the connector of the local network. */
    public static boolean fromLan(HttpServletRequest request) {
        return Boolean.TRUE.equals(request.getAttribute(LAN));
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !connector.receives(request.getLocalAddr(), request.getLocalPort());
    }

    @Override
    protected boolean shouldNotFilterErrorDispatch() {
        return false;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String path = request.getRequestURI().substring(request.getContextPath().length());
        String mapped = request.getServletPath() + (request.getPathInfo() == null ? "" : request.getPathInfo());
        boolean pair = path.equals(SuiteTokenFilter.PREFIX + "pair") && HttpMethod.POST.matches(request.getMethod());
        if (!path.startsWith(SuiteTokenFilter.PREFIX) || !mapped.startsWith(SuiteTokenFilter.PREFIX) || path.contains("..")
                || path.contains(";") || path.contains("%")
                || (pair && !pairing.codeOpen())) {
            response.setStatus(HttpServletResponse.SC_NOT_FOUND);
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write("{\"status\":404,\"code\":\"SUITE_NOT_FOUND\",\"message\":\"Not found\"}");
            return;
        }
        request.setAttribute(LAN, Boolean.TRUE);
        chain.doFilter(new Stripped(request), response);
    }

    /** The request without the user header, the app's tokens, the association header, cookies or session. */
    private static final class Stripped extends HttpServletRequestWrapper {

        Stripped(HttpServletRequest request) {
            super(request);
        }

        private static boolean hidden(String name) {
            return name != null && HIDDEN.contains(name.toLowerCase(Locale.ROOT));
        }

        @Override
        public String getHeader(String name) {
            return hidden(name) ? null : super.getHeader(name);
        }

        @Override
        public Enumeration<String> getHeaders(String name) {
            return hidden(name) ? Collections.emptyEnumeration() : super.getHeaders(name);
        }

        @Override
        public Enumeration<String> getHeaderNames() {
            return Collections.enumeration(Collections.list(super.getHeaderNames()).stream().filter(name -> !hidden(name)).toList());
        }

        @Override
        public Cookie[] getCookies() {
            return null;
        }

        @Override
        public HttpSession getSession(boolean create) {
            return null;
        }

        @Override
        public HttpSession getSession() {
            return null;
        }

        @Override
        public String getRequestedSessionId() {
            return null;
        }

        @Override
        public boolean isRequestedSessionIdValid() {
            return false;
        }
    }
}
