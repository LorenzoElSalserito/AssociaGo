package com.associago.shared.tenant;

import com.associago.shared.i18n.LocalizedException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * The association a request works on (PRD §17.2, BACKEND_SCHEMA S-05, B-08).
 * The app sends it in {@code X-Association-Id} after login; lists are always
 * scoped to it, never global.
 */
@Component
public class AssociationScope {

    public static final String HEADER = "X-Association-Id";

    /** The active association; a request without one is refused with 400. */
    public Long required() {
        HttpServletRequest request = currentRequest();
        String value = request == null ? null : request.getHeader(HEADER);
        if (value == null || value.isBlank()) {
            throw new LocalizedException("error.associationRequired");
        }
        try {
            return Long.valueOf(value.trim());
        } catch (NumberFormatException e) {
            throw new LocalizedException("error.associationRequired");
        }
    }

    /** The association named by the current request, or null outside requests or without the header. */
    public Long current() {
        HttpServletRequest request = currentRequest();
        String value = request == null ? null : request.getHeader(HEADER);
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return Long.valueOf(value.trim());
        } catch (NumberFormatException e) {
            return null;
        }
    }

    private static HttpServletRequest currentRequest() {
        return RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes
                ? attributes.getRequest() : null;
    }
}
