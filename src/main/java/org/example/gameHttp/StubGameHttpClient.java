package org.example.gameHttp;

import java.net.http.HttpRequest;
import java.util.ArrayList;
import java.util.List;

/** Offline client: returns the supplied response and records requests without accessing the network. */
public final class StubGameHttpClient implements GameHttpClient {
    private final GameHttpResult result;
    private final List<HttpRequest> requests = new ArrayList<>();

    public StubGameHttpClient(GameHttpResult result) {
        this.result = result;
    }

    @Override
    public GameHttpResult send(HttpRequest request) {
        requests.add(request);
        return result;
    }

    public List<HttpRequest> requests() {
        return List.copyOf(requests);
    }
}
