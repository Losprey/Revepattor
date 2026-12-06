package com.losprey.mealnest;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class RecipeSharePayload {
    private static final Pattern LINK = Pattern.compile("https?://[^\\s<>\\\"'\\u0000-\\u001f]+",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CHARACTER_CLASS);

    private RecipeSharePayload() {}

    static String firstLink(CharSequence value, String appHost) {
        if (value == null || value.length() > 16384) return null;
        final Matcher matcher = LINK.matcher(value);
        while (matcher.find()) {
            String candidate = matcher.group();
            if (matcher.end() != value.length() || matcher.start() != 0) {
                candidate = candidate.replaceFirst("[.,;!?]+$", "");
            }
            if (candidate.length() > 4096) continue;
            try {
                URI parsed = new URI(candidate);
                String host = parsed.getHost();
                if (host == null || parsed.getRawUserInfo() != null
                        || host.equalsIgnoreCase(appHost) || host.equalsIgnoreCase("localhost")
                        || host.startsWith("127.") || host.equals("[::1]")) continue;
                return parsed.toASCIIString();
            } catch (URISyntaxException ignored) {
                // Check the next candidate instead of starting the browser with a malformed URL.
            }
        }
        return null;
    }
}
