package org.example.gameHttp;

import java.net.URI;
import java.net.http.HttpRequest;
import java.time.Duration;
import java.util.Map;

public final class GameHttpClientGet extends GameHttpClient {
    public GameHttpClientGet(URI uri, GameCookie cookie) {
        super(HttpRequest.newBuilder(uri).GET(), cookie);
    }

    public GameHttpClientGet(URI uri, GameCookie cookie, Duration timeout) {
        super(HttpRequest.newBuilder(uri).timeout(timeout).GET(), cookie);
    }

    public GameHttpClientGet(URI uri, GameCookie cookie, Duration timeout, Map<String, String> headers) {
        super(withHeaders(HttpRequest.newBuilder(uri).timeout(timeout).GET(), headers), cookie);
    }

    private static HttpRequest.Builder withHeaders(HttpRequest.Builder builder, Map<String, String> headers) {
        headers.forEach(builder::header);
        return builder;
    }
}
