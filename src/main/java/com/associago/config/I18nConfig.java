package com.associago.config;

import com.associago.shared.i18n.Messages;
import jakarta.servlet.http.HttpServletRequest;
import java.util.Enumeration;
import java.util.Locale;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

/** Backend text follows the renderer language, sent as Accept-Language on every request. */
@Configuration
public class I18nConfig {

    @Bean
    public MessageSource messageSource() {
        return Messages.createMessageSource();
    }

    @Bean
    public LocaleResolver localeResolver() {
        // The first language of Accept-Language that the app offers, in the order the request prefers them;
        // the plain resolver would also take pt-BR as Portuguese, which is the European variant only.
        AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver() {
            @Override
            public Locale resolveLocale(HttpServletRequest request) {
                if (request.getHeader("Accept-Language") == null) {
                    return getDefaultLocale();
                }
                for (Enumeration<Locale> locales = request.getLocales(); locales.hasMoreElements();) {
                    Locale match = Messages.match(locales.nextElement());
                    if (match != null) {
                        return match;
                    }
                }
                return getDefaultLocale();
            }
        };
        resolver.setSupportedLocales(Messages.SUPPORTED_LOCALES);
        resolver.setDefaultLocale(Messages.DEFAULT_LOCALE);
        return resolver;
    }
}
