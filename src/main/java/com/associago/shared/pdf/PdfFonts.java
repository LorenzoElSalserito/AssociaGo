package com.associago.shared.pdf;

import org.apache.fontbox.ttf.CmapLookup;
import org.apache.fontbox.ttf.TTFParser;
import org.apache.pdfbox.io.RandomAccessReadBuffer;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.font.PDFont;
import org.apache.pdfbox.pdmodel.font.PDType0Font;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.EnumMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * The Unicode fonts embedded in PDFs, each as a subset of the glyphs a document uses:
 * Outfit, the suite font (static Regular and Bold instances of the variable font,
 * {@code fonts/outfit/OFL.txt}), and, for letters Outfit lacks such as Greek and Cyrillic,
 * Noto Sans, the same fallback as LibrePM (Regular and Bold reduced to Latin, Greek and Cyrillic,
 * {@code fonts/noto-sans/OFL.txt}). Both are under the
 * SIL Open Font License 1.1. Outfit has no italic: {@link PdfDocument} slants the regular face.
 */
public final class PdfFonts {

    /** A style of the suite font; ITALIC uses the regular files. */
    public enum Style { REGULAR, BOLD, ITALIC }

    /** A font file on the classpath. */
    public enum Face {
        OUTFIT_REGULAR("outfit/Outfit-Regular.ttf"),
        OUTFIT_BOLD("outfit/Outfit-Bold.ttf"),
        NOTO_REGULAR("noto-sans/NotoSans-Regular.ttf"),
        NOTO_BOLD("noto-sans/NotoSans-Bold.ttf");

        private final String file;

        Face(String file) {
            this.file = file;
        }
    }

    private static final String FOLDER = "/fonts/";
    private static final Map<Face, byte[]> BYTES = new ConcurrentHashMap<>();
    private static final Map<Integer, Boolean> COVERED = new ConcurrentHashMap<>();
    private static final Map<Face, CmapLookup> CMAPS = cmaps();

    private PdfFonts() {}

    /** The suite face for {@code style}. */
    public static Face primary(Style style) {
        return style == Style.BOLD ? Face.OUTFIT_BOLD : Face.OUTFIT_REGULAR;
    }

    /** The face drawing what {@link #primary} cannot. */
    public static Face fallback(Style style) {
        return style == Style.BOLD ? Face.NOTO_BOLD : Face.NOTO_REGULAR;
    }

    /** Embeds {@code face} in {@code document} as a subset font. */
    public static PDFont load(PDDocument document, Face face) throws IOException {
        return PDType0Font.load(document, new ByteArrayInputStream(bytes(face)));
    }

    /** True when {@code face} has a glyph for the code point. */
    public static synchronized boolean has(Face face, int codePoint) {
        return CMAPS.get(face).getGlyphId(codePoint) != 0;
    }

    /** True when every style can draw the code point, with its suite face or its fallback. */
    public static boolean covers(int codePoint) {
        return COVERED.computeIfAbsent(codePoint, cp -> {
            for (Style style : Style.values()) {
                if (!has(primary(style), cp) && !has(fallback(style), cp)) {
                    return false;
                }
            }
            return true;
        });
    }

    private static byte[] bytes(Face face) {
        return BYTES.computeIfAbsent(face, f -> {
            try (InputStream in = PdfFonts.class.getResourceAsStream(FOLDER + f.file)) {
                if (in == null) {
                    throw new IllegalStateException("Missing PDF font " + FOLDER + f.file);
                }
                return in.readAllBytes();
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        });
    }

    private static Map<Face, CmapLookup> cmaps() {
        Map<Face, CmapLookup> lookups = new EnumMap<>(Face.class);
        for (Face face : Face.values()) {
            try {
                // Kept open for the life of the class: only the character map is read from it.
                RandomAccessReadBuffer file = new RandomAccessReadBuffer(bytes(face));
                lookups.put(face, new TTFParser().parse(file).getUnicodeCmapLookup());
            } catch (IOException e) {
                throw new UncheckedIOException(e);
            }
        }
        return lookups;
    }
}
