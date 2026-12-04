package com.example.taskmanager;

import com.example.taskmanager.service.HtmlSanitizer;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

import static org.assertj.core.api.Assertions.assertThat;

class HtmlSanitizerTest {
    private final HtmlSanitizer sanitizer = new HtmlSanitizer();

    @ParameterizedTest
    @MethodSource("maliciousHtml")
    void stripsExecutableMarkup(String html, String forbidden) {
        assertThat(sanitizer.sanitize(html)).doesNotContainIgnoringCase(forbidden);
    }

    static Stream<Arguments> maliciousHtml() {
        return Stream.of(
                Arguments.of("<p>Hello<script>alert(1)</script></p>", "<script"),
                Arguments.of("<p onclick=\"alert(1)\">Hello</p>", "onclick"),
                Arguments.of("<img src=x onerror=alert(1)>", "onerror"),
                Arguments.of("<a href=\"javascript:alert(1)\">click</a>", "javascript:"),
                Arguments.of("<a href=\"jav&#x61;script:alert(1)\">click</a>", "javascript:"),
                Arguments.of("<a href=\"data:text/html;base64,PHNjcmlwdD4=\">click</a>", "data:"),
                Arguments.of("<svg onload=alert(1)><circle/></svg>", "<svg"),
                Arguments.of("<math><mtext><img src=x onerror=alert(1)></mtext></math>", "onerror"),
                Arguments.of("<iframe srcdoc=\"<script>alert(1)</script>\"></iframe>", "<iframe"),
                Arguments.of("<form action=\"https://evil.example\"><input name=x></form>", "<form"),
                Arguments.of("<p style=\"background:url(javascript:alert(1))\">text</p>", "style="),
                Arguments.of("<object data=\"data:text/html,test\"></object><embed src=x>", "<object"));
    }

    @Test
    void preservesSupportedFormattingAndSafeLinks() {
        String safe = sanitizer.sanitize("<p><strong>bold</strong> <em>italic</em></p>"
                + "<ul><li>one</li></ul><table><tr><td>cell</td></tr></table>"
                + "<a href=\"https://example.com\" title=\"safe\">link</a>");
        assertThat(safe).contains("<strong>bold</strong>", "<em>italic</em>", "<li>one</li>",
                "<td>cell</td>", "href=\"https://example.com\"", "nofollow");
        assertThat(sanitizer.sanitize(safe)).isEqualTo(safe);
    }

    @Test
    void nullDescriptionBecomesEmpty() {
        assertThat(sanitizer.sanitize(null)).isEmpty();
    }
}
