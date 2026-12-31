package com.associago.security;

import com.associago.assistant.AssistantTokens;
import com.associago.document.DocumentExportService;
import com.associago.security.account.AccountSessions;
import com.associago.shared.i18n.Messages;
import com.associago.suite.SuitePeers;
import com.associago.suite.SuiteTokenFilter;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.ObjectPostProcessor;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.header.HeaderWriterFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

/**
 * Configurazione Spring Security per AssociaGo
 *
 * @author Lorenzo DM
 * @since 0.1.0
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    /** BCrypt cost 12 (TRD-SEC-006); hashes made with the earlier cost still match and are kept. */
    static final int BCRYPT_STRENGTH = 12;

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(BCRYPT_STRENGTH);
    }

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            AuthProperties authProperties,
            ApiTokenService apiTokenService,
            AccountSessions accountSessions,
            SuitePeers suitePeers,
            AssistantTokens assistantTokens,
            Messages messages,
            ObjectMapper objectMapper,
            CorsConfigurationSource corsConfigurationSource
    ) throws Exception {

        // Security headers go out before the request is handled, not when the response is committed:
        // a streamed download (backup export) commits on its async thread, and writing the headers
        // there raced with the request thread finishing the same response.
        http.headers(headers -> headers.addObjectPostProcessor(new ObjectPostProcessor<HeaderWriterFilter>() {
            @Override
            public <O extends HeaderWriterFilter> O postProcess(O filter) {
                filter.setShouldWriteHeadersEagerly(true);
                return filter;
            }
        }));
        // The suite API (paired app, its own token) in every profile; the other filters leave it alone.
        http.addFilterBefore(new SuiteTokenFilter(suitePeers, messages, objectMapper), UsernamePasswordAuthenticationFilter.class);
        // The local API of the AI assistants, with personal tokens: the same.
        http.addFilterBefore(new LocalApiFilter(assistantTokens, messages, objectMapper), UsernamePasswordAuthenticationFilter.class);

        // Desktop profile (auth disabled): the backend listens on 127.0.0.1 and
        // every API call must carry the per-launch token published in the
        // owner-only connection.json (ADR-014). CORS admits only the app's own
        // pages: origin "null" (file:// in the package) and the dev server.
        if (!authProperties.isEnabled()) {
            http.cors(cors -> cors.configurationSource(desktopCorsConfigurationSource()));
            http.csrf(AbstractHttpConfigurer::disable);
            http.addFilterBefore(new ApiTokenFilter(apiTokenService, messages, objectMapper), UsernamePasswordAuthenticationFilter.class);
            // Named accounts and roles (B-15) on top of the per-launch token: the session filter decides.
            http.addFilterAfter(new SessionFilter(accountSessions, messages, objectMapper), ApiTokenFilter.class);
            http.authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
            http.httpBasic(AbstractHttpConfigurer::disable);
            return http.build();
        }

        http.cors(cors -> cors.configurationSource(corsConfigurationSource));

        // Server profile: the API authenticates with the session token in a header (B-15), which a cross-site
        // form cannot send, so it needs no CSRF token; any other page keeps the CSRF cookie (XSRF-TOKEN).
        http.csrf(csrf -> csrf
                .csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                .ignoringRequestMatchers("/api/**")
        );
        http.addFilterBefore(new SessionFilter(accountSessions, messages, objectMapper), UsernamePasswordAuthenticationFilter.class);

        http.authorizeHttpRequests(auth -> auth
                // Endpoint pubblici (sempre accessibili). B-24: solo percorsi che
                // esistono; login-url, csrf, /api/health e /api/bootstrap non
                // hanno controller e sono stati tolti.
                .requestMatchers(
                        "/error",
                        "/actuator/health",
                        "/actuator/info"
                ).permitAll()
                // API: the session filter admits sign-in and recovery and checks account, association and role.
                .requestMatchers("/api/**").permitAll()
                // Richieste statiche (frontend) sempre permesse
                .anyRequest().permitAll()
        );

        http.logout(logout -> logout
                .logoutUrl("/api/auth/logout")
                .deleteCookies("JSESSIONID", "XSRF-TOKEN")
                .invalidateHttpSession(true)
        );

        http.httpBasic(AbstractHttpConfigurer::disable);

        return http.build();
    }

    /**
     * Profile with authentication enabled: only the origins configured in
     * {@code associago.cors.allowed-origins}, never "*" with credentials.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @org.springframework.beans.factory.annotation.Value("${associago.cors.allowed-origins:}") List<String> allowedOrigins) {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(allowedOrigins.stream().map(String::trim).filter(o -> !o.isEmpty() && !"*".equals(o)).toList());
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    /** Origins of the desktop app: packaged pages (origin "null") and the Vite dev server. */
    static final List<String> DESKTOP_ORIGINS = List.of("null", "http://localhost:5173", "http://127.0.0.1:5173");
    static final List<String> DESKTOP_HEADERS = List.of(
            "Accept", "Accept-Language", "Content-Type", "X-Association-Id", ApiTokenService.HEADER,
            AccountSessions.HEADER);

    static CorsConfigurationSource desktopCorsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(DESKTOP_ORIGINS);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(DESKTOP_HEADERS);
        configuration.setExposedHeaders(List.of("Content-Disposition", DocumentExportService.SHA256_HEADER));
        configuration.setAllowCredentials(false);
        configuration.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
