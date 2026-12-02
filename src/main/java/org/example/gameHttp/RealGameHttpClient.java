package org.example.gameHttp;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

/** Sends exactly once per call; never retries or follows redirects. */
public final class RealGameHttpClient implements GameHttpClient {
    @Override
    public GameHttpResult send(HttpRequest request) throws IOException, InterruptedException {
        try (var client = HttpClient.newHttpClient()) {
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());
            return new GameHttpResult(response.statusCode(), response.body());
        }
    }
}
