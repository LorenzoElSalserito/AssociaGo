package com.associago.assistant;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The tool an endpoint of the local API serves and the scope it needs ({@link AssistantToolInterceptor}). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@interface AssistantTool {

    /** Name of the tool in the activity log. */
    String value();

    AssistantScope scope();
}
