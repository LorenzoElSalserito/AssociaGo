package com.associago.shared.i18n;

import com.associago.config.I18nConfig;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.text.MessageFormat;
import java.util.Locale;
import java.util.Properties;
import java.util.Set;
import java.util.TreeSet;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.servlet.LocaleResolver;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

/** Every supported language, the later ones included, has a complete and valid bundle and is resolved. */
class MessageBundleLanguagesTests {

    @Test
    void everySupportedLanguageHasACompleteBundle() throws Exception {
        Set<String> reference = new TreeSet<>(load("it").stringPropertyNames());
        assertThat(Messages.SUPPORTED_LOCALES).hasSize(8);
        for (Locale locale : Messages.SUPPORTED_LOCALES) {
            String language = locale.getLanguage();
            Properties bundle = load(language);
            assertThat(new TreeSet<>(bundle.stringPropertyNames())).as("keys of messages_%s.properties", language).isEqualTo(reference);
            for (String key : bundle.stringPropertyNames()) {
                String value = bundle.getProperty(key);
                assertThat(value).as("%s in %s", key, language).isNotBlank();
                assertThatCode(() -> new MessageFormat(value, locale).format(new Object[]{"a", "b", "c"}))
                        .as("%s in %s", key, language).doesNotThrowAnyException();
                assertThat(value.replace("''", "")).as("%s in %s", key, language).doesNotContain("'");
            }
        }
    }

    @Test
    void resolvesTheLaterLanguages() {
        Messages messages = Messages.standalone();
        assertThat(messages.get(Locale.forLanguageTag("nl-NL"), "financial.totalIncome")).isEqualTo("Totale inkomsten");
        assertThat(messages.get(Locale.forLanguageTag("pl"), "financial.totalIncome")).isEqualTo("Przychody łącznie");
        assertThat(messages.get(Locale.forLanguageTag("pt-PT"), "financial.totalIncome")).isEqualTo("Total de receitas");
        assertThat(messages.get(Locale.forLanguageTag("pt"), "financial.totalIncome")).isEqualTo("Total de receitas");
        assertThat(messages.get(Locale.forLanguageTag("ja"), "financial.totalIncome")).isEqualTo("Totale entrate");
    }

    @Test
    void acceptLanguageTakesTheFirstOfferedLanguageAndOnlyEuropeanPortuguese() {
        LocaleResolver resolver = new I18nConfig().localeResolver();
        assertThat(resolver.resolveLocale(request("pt-PT,pt;q=0.9"))).isEqualTo(Locale.forLanguageTag("pt"));
        assertThat(resolver.resolveLocale(request("pt-BR"))).isEqualTo(Locale.ITALIAN);
        assertThat(resolver.resolveLocale(request("pt-BR,de;q=0.8"))).isEqualTo(Locale.GERMAN);
        assertThat(resolver.resolveLocale(request("ja,pl;q=0.5"))).isEqualTo(Locale.forLanguageTag("pl"));
        assertThat(resolver.resolveLocale(request("nl-BE"))).isEqualTo(Locale.forLanguageTag("nl"));
        assertThat(resolver.resolveLocale(new MockHttpServletRequest())).isEqualTo(Locale.ITALIAN);
    }

    private static MockHttpServletRequest request(String acceptLanguage) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.addHeader("Accept-Language", acceptLanguage);
        return request;
    }

    private static Properties load(String language) throws Exception {
        Properties properties = new Properties();
        try (InputStream in = MessageBundleLanguagesTests.class.getResourceAsStream("/i18n/messages_" + language + ".properties")) {
            assertThat(in).as("messages_%s.properties", language).isNotNull();
            properties.load(new InputStreamReader(in, StandardCharsets.UTF_8));
        }
        return properties;
    }
}
