package com.associago.assistant;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Checks and records the tool calls of the local API. */
@Configuration
class AssistantWebConfig implements WebMvcConfigurer {

    private final AssistantToolInterceptor interceptor;

    AssistantWebConfig(AssistantToolInterceptor interceptor) {
        this.interceptor = interceptor;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(interceptor).addPathPatterns(LocalApiController.PATH + "/**");
    }
}
