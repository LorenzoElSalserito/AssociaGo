package com.associago.shared.pdf;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.Callable;

/**
 * What a generated document says about itself in its footer (TRD-PDF-002, PDF-004): its number in the
 * register of exported documents and when it was made. The register sets it around the rendering with
 * {@link #during}; a document rendered outside the register (previews, tests) has no number.
 *
 * @param number        register number, such as 2026-000123; null when the document is not registered
 * @param generatedAtUtc when the document was made, in UTC
 */
public record DocumentStamp(String number, LocalDateTime generatedAtUtc) {

    private static final ThreadLocal<DocumentStamp> CURRENT = new ThreadLocal<>();

    /** The stamp of the document being rendered on this thread, or an unnumbered one for now. */
    public static DocumentStamp current() {
        DocumentStamp stamp = CURRENT.get();
        return stamp != null ? stamp : new DocumentStamp(null, LocalDateTime.now(ZoneOffset.UTC).withNano(0));
    }

    /** Renders with this stamp in effect: the document's footer and notice read it through {@link #current}. */
    public <T> T during(Callable<T> rendering) throws Exception {
        DocumentStamp previous = CURRENT.get();
        CURRENT.set(this);
        try {
            return rendering.call();
        } finally {
            if (previous == null) {
                CURRENT.remove();
            } else {
                CURRENT.set(previous);
            }
        }
    }

    /** The generation time on this computer's clock, as people read it on the document. */
    public LocalDateTime localTime() {
        return generatedAtUtc.atOffset(ZoneOffset.UTC).atZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
    }
}
