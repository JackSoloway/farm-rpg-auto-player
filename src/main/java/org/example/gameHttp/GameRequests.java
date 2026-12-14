package org.example.gameHttp;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.http.HttpRequest;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.HashMap;
import java.util.Map;
import java.util.Properties;

/** Shared request settings only; game-specific addresses and parameters belong to callers. */
public final class GameRequests {
    private static final String HEADER_PREFIX = "app.game.headers.";
    private static final Map<String, String> HEADERS = loadHeaders();

    private GameRequests() {
    }

    public static HttpRequest.Builder builder(URI uri, GameCookie cookie, Duration timeout) {
        var builder = HttpRequest.newBuilder(uri).timeout(timeout);
        HEADERS.forEach(builder::header);
        String rawCookie = cookie.getRawValue();

        if (rawCookie != null && !rawCookie.isBlank()) {
            builder.header(GameCookie.header, rawCookie);
        }

        return builder;
    }

    /** Shared headers are loaded once, including when running a standalone task check. */
    private static Map<String, String> loadHeaders() {
        var properties = new Properties();

        try (var input = GameRequests.class.getResourceAsStream("/application.properties")) {
            if (input == null) {
                throw new IllegalStateException("Missing application.properties on the classpath");
            }

            properties.load(new InputStreamReader(input, StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new UncheckedIOException("Cannot load game request headers", e);
        }

        var headers = new HashMap<String, String>();

        for (String key : properties.stringPropertyNames()) {
            if (key.startsWith(HEADER_PREFIX)) {
                String name = key.substring(HEADER_PREFIX.length());

                if (name.equalsIgnoreCase(GameCookie.header)) {
                    throw new IllegalArgumentException("Pass Cookie through GameCookie, not shared properties");
                }

                headers.put(name, properties.getProperty(key));
            }
        }

        return Map.copyOf(headers);
    }
}
