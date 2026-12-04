package com.example.taskmanager.service;

import org.owasp.html.HtmlPolicyBuilder;
import org.owasp.html.PolicyFactory;
import org.springframework.stereotype.Component;

@Component
public class HtmlSanitizer {
    private static final PolicyFactory POLICY = new HtmlPolicyBuilder()
            .allowElements("p", "br", "strong", "b", "em", "i", "u", "s", "blockquote",
                    "ul", "ol", "li", "h2", "h3", "h4", "pre", "code", "a",
                    "table", "thead", "tbody", "tr", "th", "td")
            .allowAttributes("href", "title").onElements("a")
            .allowUrlProtocols("https", "http", "mailto")
            .requireRelNofollowOnLinks()
            .toFactory();

    public String sanitize(String html) {
        return html == null ? "" : POLICY.sanitize(html);
    }
}
