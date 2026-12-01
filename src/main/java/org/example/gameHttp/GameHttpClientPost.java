package org.example.gameHttp;

import java.net.URI;
import java.net.http.HttpRequest;
import java.time.Duration;
import java.util.Map;

public final class GameHttpClientPost extends GameHttpClient {
    public GameHttpClientPost(URI uri, GameCookie cookie) {
        super(HttpRequest.newBuilder(uri).POST(HttpRequest.BodyPublishers.noBody()), cookie);
    }

    public GameHttpClientPost(URI uri, GameCookie cookie, String body) {
        super(HttpRequest.newBuilder(uri).POST(HttpRequest.BodyPublishers.ofString(body)), cookie);
    }

    public GameHttpClientPost(URI uri, GameCookie cookie, String body, Duration timeout, Map<String, String> headers) {
        super(withHeaders(HttpRequest.newBuilder(uri).timeout(timeout)
                .POST(HttpRequest.BodyPublishers.ofString(body)), headers), cookie);
    }

    private static HttpRequest.Builder withHeaders(HttpRequest.Builder builder, Map<String, String> headers) {
        headers.forEach(builder::header);
        return builder;
    }
}
