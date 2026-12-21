package com.associago.shared.web;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import java.lang.reflect.Field;
import java.lang.reflect.Type;
import org.springframework.core.MethodParameter;
import org.springframework.core.annotation.AnnotatedElementUtils;
import org.springframework.http.HttpInputMessage;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.util.ReflectionUtils;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.servlet.mvc.method.annotation.RequestBodyAdviceAdapter;

/**
 * A POST creates a record, so the record's own id never comes from the request body.
 *
 * <p>Many create endpoints take the JPA entity itself as the body and save it. With an id in the body,
 * {@code save} would merge into that existing row: a create would overwrite someone else's record and skip
 * the checks its update endpoint makes (for example the association scope of PUT /users/{id}). Clearing the
 * top-level id here covers every such endpoint at once. Ids of referenced records ({@code "user": {"id": 5}})
 * are links, not the record being created, and stay as sent.
 */
@ControllerAdvice
public class NewRecordBodyAdvice extends RequestBodyAdviceAdapter {

    @Override
    public boolean supports(MethodParameter parameter, Type targetType,
                            Class<? extends HttpMessageConverter<?>> converterType) {
        return parameter.getMethod() != null
                && AnnotatedElementUtils.hasAnnotation(parameter.getMethod(), PostMapping.class)
                && parameter.getParameterType().isAnnotationPresent(Entity.class);
    }

    @Override
    public Object afterBodyRead(Object body, HttpInputMessage inputMessage, MethodParameter parameter,
                                Type targetType, Class<? extends HttpMessageConverter<?>> converterType) {
        if (body != null) {
            clearId(body);
        }
        return body;
    }

    static void clearId(Object entity) {
        ReflectionUtils.doWithFields(entity.getClass(), field -> {
            ReflectionUtils.makeAccessible(field);
            ReflectionUtils.setField(field, entity, null);
        }, NewRecordBodyAdvice::isGeneratedId);
    }

    private static boolean isGeneratedId(Field field) {
        // Only database-generated ids: an id the application assigns itself is data, not a row to merge into.
        return field.isAnnotationPresent(Id.class) && field.isAnnotationPresent(GeneratedValue.class)
                && !field.getType().isPrimitive();
    }
}
