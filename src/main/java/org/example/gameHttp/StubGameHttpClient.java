package org.example.gameHttp;

import java.net.http.HttpRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/** Offline client: returns the supplied response and records requests without accessing the network. */
public final class StubGameHttpClient implements GameHttpClient {
    private final GameHttpResult result;
    private final List<HttpRequest> requests = new ArrayList<>();

    public StubGameHttpClient(GameHttpResult result) {
        this.result = Objects.requireNonNull(result);
    }

    @Override
    public GameHttpResult send(HttpRequest request) {
        requests.add(Objects.requireNonNull(request));
        return result;
    }

    public List<HttpRequest> requests() {
        return List.copyOf(requests);
    }
}
