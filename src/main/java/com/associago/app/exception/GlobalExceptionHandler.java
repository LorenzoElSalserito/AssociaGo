package com.associago.app.exception;

import com.associago.shared.i18n.Messages;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.nio.file.AccessDeniedException;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@ControllerAdvice
public class GlobalExceptionHandler {

    /** Codes the renderer translates itself, sent as the exception message (e.g. MOTION_VOTES_NEGATIVE). */
    private static final Pattern CODE = Pattern.compile("[A-Z][A-Z0-9_]{2,63}");

    private static final Logger logger = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final Messages messages;

    public GlobalExceptionHandler(Messages messages) {
        this.messages = messages;
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Object> handleValidationErrors(MethodArgumentNotValidException ex, WebRequest request) {
        List<Map<String, String>> validationErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> {
                    Map<String, String> err = new LinkedHashMap<>();
                    err.put("field", fe.getField());
                    err.put("message", fe.getDefaultMessage());
                    return err;
                })
                .collect(Collectors.toList());

        // Field messages are already interpolated by Bean Validation in the request locale.
        Map<String, Object> body = buildBody(HttpStatus.BAD_REQUEST, "error.validation", messages.get("error.validation"), request);
        body.put("validationErrors", validationErrors);
        return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
    }

    /** Refused sign-ins and requests (B-15): 401, 403, 409 or 429 with a translated message. */
    @ExceptionHandler(com.associago.security.account.AuthException.class)
    public ResponseEntity<Object> handleAuth(com.associago.security.account.AuthException ex, WebRequest request) {
        Map<String, Object> body = buildBody(ex.getStatus(), ex.getCode(), messages.describe(ex), request);
        return new ResponseEntity<>(body, ex.getStatus());
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Object> handleIllegalArgument(IllegalArgumentException ex, WebRequest request) {
        // Every answer carries a stable code and a message in the request language (DESIGN_BRIEF §8.4):
        // LocalizedException is resolved from the bundles, a code-shaped message is a code the renderer
        // translates, and any other text is technical: it goes in "detail", behind a generic message.
        if (ex instanceof com.associago.shared.i18n.LocalizedException localized) {
            return badRequest(localized.getCode(), messages.describe(ex), null, request);
        }
        String text = ex.getMessage();
        if (text != null && CODE.matcher(text).matches()) {
            return badRequest(text, text, null, request);
        }
        logger.warn("Request refused at {}: {}", request.getDescription(false), text);
        return badRequest("error.badRequest", messages.get("error.badRequest"), text, request);
    }

    // A body that is not valid JSON, a path or query value of the wrong type, a missing parameter:
    // the client's error, not an internal one.
    @ExceptionHandler({org.springframework.http.converter.HttpMessageNotReadableException.class,
            org.springframework.web.method.annotation.MethodArgumentTypeMismatchException.class,
            org.springframework.web.bind.MissingServletRequestParameterException.class})
    public ResponseEntity<Object> handleBadInput(Exception ex, WebRequest request) {
        logger.warn("Malformed request at {}: {}", request.getDescription(false), ex.getMessage());
        return badRequest("error.badRequest", messages.get("error.badRequest"), ex.getMessage(), request);
    }

    private ResponseEntity<Object> badRequest(String code, String message, String detail, WebRequest request) {
        Map<String, Object> body = buildBody(HttpStatus.BAD_REQUEST, code, message, request);
        if (detail != null && !detail.isBlank()) {
            body.put("detail", detail);
        }
        return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(jakarta.persistence.EntityNotFoundException.class)
    public ResponseEntity<Object> handleEntityNotFound(jakarta.persistence.EntityNotFoundException ex, WebRequest request) {
        String text = ex.getMessage();
        boolean coded = text != null && CODE.matcher(text).matches();
        Map<String, Object> body = coded
                ? buildBody(HttpStatus.NOT_FOUND, text, text, request)
                : buildBody(HttpStatus.NOT_FOUND, "error.notFound", messages.get("error.notFound"), request);
        return new ResponseEntity<>(body, HttpStatus.NOT_FOUND);
    }

    // Unknown paths (including removed endpoints) are 404, not an internal error.
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Object> handleNoResource(NoResourceFoundException ex, WebRequest request) {
        Map<String, Object> body = buildBody(HttpStatus.NOT_FOUND, "error.notFound", messages.get("error.notFound"), request);
        return new ResponseEntity<>(body, HttpStatus.NOT_FOUND);
    }

    // A method the endpoint does not offer (e.g. writes removed from /api/v1/members) is the client's error.
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Object> handleMethodNotSupported(HttpRequestMethodNotSupportedException ex, WebRequest request) {
        Map<String, Object> body = buildBody(HttpStatus.METHOD_NOT_ALLOWED, "error.methodNotAllowed",
                messages.get("error.methodNotAllowed"), request);
        body.put("detail", ex.getMessage());
        return new ResponseEntity<>(body, HttpStatus.METHOD_NOT_ALLOWED);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Object> handleAccessDenied(AccessDeniedException ex, WebRequest request) {
        Map<String, Object> body = buildBody(HttpStatus.FORBIDDEN, "error.accessDenied", messages.get("error.accessDenied"), request);
        return new ResponseEntity<>(body, HttpStatus.FORBIDDEN);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Object> handleDataIntegrityViolation(DataIntegrityViolationException ex, WebRequest request) {
        logger.warn("Data integrity violation: {}", ex.getMostSpecificCause().getMessage());
        Map<String, Object> body = buildBody(HttpStatus.CONFLICT, "error.dataIntegrity", messages.get("error.dataIntegrity"), request);
        return new ResponseEntity<>(body, HttpStatus.CONFLICT);
    }

    // A request without its association (S-05) or another required header.
    @ExceptionHandler(org.springframework.web.bind.MissingRequestHeaderException.class)
    public ResponseEntity<Object> handleMissingHeader(
            org.springframework.web.bind.MissingRequestHeaderException ex, WebRequest request) {
        if ("X-Association-Id".equalsIgnoreCase(ex.getHeaderName())) {
            return badRequest("error.associationRequired", messages.get("error.associationRequired"), null, request);
        }
        return badRequest("error.badRequest", messages.get("error.badRequest"), ex.getMessage(), request);
    }

    // A row of another association (S-05): the same answer as a missing row,
    // also when JPA or the transaction manager wrapped the guard's exception.
    @ExceptionHandler(com.associago.shared.tenant.ForeignAssociationException.class)
    public ResponseEntity<Object> handleForeignAssociation(Exception ex, WebRequest request) {
        Map<String, Object> body = buildBody(HttpStatus.NOT_FOUND, "error.notFound", messages.get("error.notFound"), request);
        return new ResponseEntity<>(body, HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> handleAllExceptions(Exception ex, WebRequest request) {
        for (Throwable cause = ex.getCause(); cause != null && cause != cause.getCause(); cause = cause.getCause()) {
            if (cause instanceof com.associago.shared.tenant.ForeignAssociationException) {
                return handleForeignAssociation(ex, request);
            }
        }
        logger.error("Unhandled exception at {}: {}", request.getDescription(false), ex.getMessage(), ex);
        Map<String, Object> body = buildBody(HttpStatus.INTERNAL_SERVER_ERROR, "error.internal", messages.get("error.internal"), request);
        return new ResponseEntity<>(body, HttpStatus.INTERNAL_SERVER_ERROR);
    }

    private Map<String, Object> buildBody(HttpStatus status, String code, String message, WebRequest request) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("timestamp", Instant.now().toString());
        body.put("status", status.value());
        body.put("error", status.getReasonPhrase());
        body.put("code", code);
        body.put("message", message);
        if (request instanceof ServletWebRequest swr) {
            body.put("path", swr.getRequest().getRequestURI());
        }
        return body;
    }
}
