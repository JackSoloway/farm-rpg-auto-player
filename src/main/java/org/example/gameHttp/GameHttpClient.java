package org.example.gameHttp;

import java.io.IOException;
import java.net.http.HttpRequest;

/** Sends a prepared request; implementations decide how the response is obtained. */
@FunctionalInterface
public interface GameHttpClient {
    GameHttpResult send(HttpRequest request) throws IOException, InterruptedException;
}
