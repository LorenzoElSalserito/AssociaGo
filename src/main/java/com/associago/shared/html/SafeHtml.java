package com.associago.shared.html;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Entities;
import org.jsoup.safety.Safelist;

import java.nio.charset.StandardCharsets;

/**
 * Whitelist sanitiser for HTML written by users: communication bodies and
 * certificate templates (TRD-SEC-046, RD-08). Only text formatting, lists,
 * tables and links survive; scripts, event handlers, styles, frames, forms
 * and images (remote images would be fetched by an offline app) are removed.
 * Merge fields such as {@code {{firstName}}} are plain text and are kept.
 */
public final class SafeHtml {

    private static final Safelist SAFELIST = new Safelist()
            .addTags("p", "br", "div", "span", "strong", "b", "em", "i", "u", "s", "small", "sub", "sup",
                    "h1", "h2", "h3", "h4", "blockquote", "hr", "ul", "ol", "li",
                    "table", "thead", "tbody", "tr", "th", "td", "a")
            .addAttributes("a", "href", "title")
            .addAttributes("th", "colspan", "rowspan")
            .addAttributes("td", "colspan", "rowspan")
            .addProtocols("a", "href", "http", "https", "mailto")
            .addEnforcedAttribute("a", "rel", "noopener noreferrer");

    private static final Document.OutputSettings OUTPUT = new Document.OutputSettings()
            .prettyPrint(false)
            .charset(StandardCharsets.UTF_8)
            .escapeMode(Entities.EscapeMode.base);

    private SafeHtml() {
    }

    /** Returns the whitelisted subset of {@code html}; {@code null} stays {@code null}. */
    public static String clean(String html) {
        if (html == null || html.isEmpty()) {
            return html;
        }
        return Jsoup.clean(html, "", SAFELIST, OUTPUT);
    }
}
