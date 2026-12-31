package com.associago.assistant;

import com.associago.compliance.AuditService;
import com.associago.security.account.AuthException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Every tool call is checked and written to the activity log before it runs (ADR-020 §4): a call the log cannot
 * record does not start, and a refused one is recorded too.
 */
@Component
class AssistantToolInterceptor implements HandlerInterceptor {

    private static final Logger log = LoggerFactory.getLogger(AssistantToolInterceptor.class);

    private final AuditService audit;

    AssistantToolInterceptor(AuditService audit) {
        this.audit = audit;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        AssistantTool tool = handler instanceof HandlerMethod method ? method.getMethodAnnotation(AssistantTool.class) : null;
        if (tool == null) {
            return true;
        }
        AssistantCaller caller = (AssistantCaller) request.getAttribute(AssistantCaller.ATTRIBUTE);
        boolean allowed = caller.may(tool.scope());
        String action = !allowed ? "AI_DENIED" : tool.scope().write() ? "AI_WRITE" : "AI_READ";
        try {
            audit.logAs(caller.account().accountId(), caller.account().displayName(), caller.account().associationId(), action,
                    "AssistantToken", caller.tokenId(), tool.value() + " (" + caller.tokenName() + ")");
        } catch (RuntimeException e) {
            log.error("Assistant call refused: the activity log could not record it", e);
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "assistant.logUnavailable");
        }
        if (!allowed) {
            throw new AuthException(HttpStatus.FORBIDDEN, "assistant.scopeMissing", tool.scope().value());
        }
        return true;
    }
}
