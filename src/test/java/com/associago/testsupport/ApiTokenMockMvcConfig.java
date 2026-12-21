package com.associago.testsupport;

import com.associago.security.ApiTokenService;
import com.associago.security.account.AccountPrincipal;
import com.associago.security.account.AccountRole;
import com.associago.security.account.AccountSessions;
import com.associago.shared.tenant.AssociationScope;
import org.springframework.boot.test.autoconfigure.web.servlet.MockMvcBuilderCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/**
 * Every auto-configured MockMvc sends the per-launch API token, like the real
 * app does (ADR-014). Tests about the token itself build their own MockMvc.
 * <p>
 * B-15: it also signs the request in, as an administrator of the association the request names in
 * {@code X-Association-Id} (or of none, for requests without it), unless the test sends its own
 * {@value AccountSessions#HEADER}. Tests about sign-in and roles send their own session.
 */
@Configuration
public class ApiTokenMockMvcConfig {

    public static final String TEST_ADMIN = "Test administrator";

    @Bean
    MockMvcBuilderCustomizer apiTokenHeader(ApiTokenService tokens, AccountSessions sessions) {
        return builder -> builder.defaultRequest(
                MockMvcRequestBuilders.get("/").header(ApiTokenService.HEADER, tokens.token())
                        .with(signedInAdmin(sessions)));
    }

    static RequestPostProcessor signedInAdmin(AccountSessions sessions) {
        return request -> {
            if (request.getHeader(AccountSessions.HEADER) == null) {
                String association = request.getHeader(AssociationScope.HEADER);
                Long associationId = association == null || association.isBlank() ? null : Long.valueOf(association.trim());
                request.addHeader(AccountSessions.HEADER, sessions.open(
                        new AccountPrincipal(null, associationId, "test-admin", TEST_ADMIN, AccountRole.ADMIN)));
            }
            return request;
        };
    }
}
