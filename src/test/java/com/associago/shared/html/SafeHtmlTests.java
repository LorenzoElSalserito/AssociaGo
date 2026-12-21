package com.associago.shared.html;

import com.associago.certificate.CertificateTemplate;
import com.associago.communication.Communication;
import com.associago.communication.CommunicationTemplate;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/** TRD-SEC-046: user-written HTML is stored as a whitelisted subset. */
class SafeHtmlTests {

    @Test
    void scriptsHandlersAndDangerousUrlsAreRemoved() {
        String dirty = "<p onclick=\"steal()\">Ciao<script>alert(1)</script></p>"
                + "<a href=\"javascript:alert(1)\">x</a><img src=x onerror=alert(1)>"
                + "<iframe src=\"https://evil.example\"></iframe><style>body{}</style>"
                + "<form action=\"https://evil.example\"><input name=p></form>";
        String clean = SafeHtml.clean(dirty);
        assertThat(clean).doesNotContainIgnoringCase("script").doesNotContain("onclick").doesNotContain("onerror")
                .doesNotContain("javascript:").doesNotContain("<img").doesNotContain("<iframe")
                .doesNotContain("<style").doesNotContain("<form").doesNotContain("<input");
        assertThat(clean).contains("<p>Ciao</p>");
    }

    @Test
    void formattingMergeFieldsAndAccentsAreKept() {
        String html = "<h2>Attestato</h2><p>Si certifica che <strong>{{firstName}} {{lastName}}</strong> ha partecipato "
                + "all'attività <em>«Laboratorio»</em> – più di 10 ore.</p><ul><li>uno</li></ul>"
                + "<table><tr><td colspan=\"2\">cella</td></tr></table>";
        String clean = SafeHtml.clean(html);
        assertThat(clean).contains("<h2>Attestato</h2>", "<strong>{{firstName}} {{lastName}}</strong>",
                "«Laboratorio»", "più", "<li>uno</li>", "colspan=\"2\"");
    }

    @Test
    void linksKeepSafeProtocolsAndGetNoopener() {
        assertThat(SafeHtml.clean("<a href=\"https://associago.example/info\">info</a>"))
                .isEqualTo("<a href=\"https://associago.example/info\" rel=\"noopener noreferrer\">info</a>");
        assertThat(SafeHtml.clean("<a href=\"mailto:segreteria@example.org\">scrivi</a>")).contains("mailto:");
    }

    @Test
    void nullAndEmptyStayAsTheyAre() {
        assertThat(SafeHtml.clean(null)).isNull();
        assertThat(SafeHtml.clean("")).isEmpty();
    }

    @Test
    void everyEntityThatStoresHtmlSanitisesOnWrite() {
        String dirty = "<p>ok</p><script>alert(1)</script>";
        var communication = new Communication();
        communication.setBodyHtml(dirty);
        var communicationTemplate = new CommunicationTemplate();
        communicationTemplate.setBodyHtml(dirty);
        var certificateTemplate = new CertificateTemplate();
        certificateTemplate.setBodyHtml(dirty);
        assertThat(communication.getBodyHtml()).isEqualTo("<p>ok</p>");
        assertThat(communicationTemplate.getBodyHtml()).isEqualTo("<p>ok</p>");
        assertThat(certificateTemplate.getBodyHtml()).isEqualTo("<p>ok</p>");
    }
}
