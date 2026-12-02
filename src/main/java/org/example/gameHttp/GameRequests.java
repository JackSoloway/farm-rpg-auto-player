package org.example.gameHttp;

import java.net.URI;
import java.net.http.HttpRequest;
import java.time.Duration;
import java.util.Objects;

/** Shared request settings only; game-specific addresses and parameters belong to callers. */
public final class GameRequests {
    private GameRequests() {
    }

    public static HttpRequest.Builder builder(URI uri, GameCookie cookie, Duration timeout) {
        Objects.requireNonNull(cookie);
        var builder = HttpRequest.newBuilder(uri).timeout(timeout);
        String rawCookie = cookie.getRawValue();

        if (rawCookie != null && !rawCookie.isBlank()) {
            builder.header(GameCookie.header, rawCookie);
        }

        return builder;
    }
}
