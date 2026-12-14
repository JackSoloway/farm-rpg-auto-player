package org.example.gameHttp;

import java.io.IOException;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

/** Sends exactly once per call; never retries or follows redirects. */
public final class RealGameHttpClient implements GameHttpClient {
    private final Duration defaultTimeout;

    public RealGameHttpClient(Duration defaultTimeout) {
        if (defaultTimeout.isZero() || defaultTimeout.isNegative()) {
            throw new IllegalArgumentException("Timeout must be positive");
        }

        this.defaultTimeout = defaultTimeout;
    }

    @Override
    public GameHttpResult send(HttpRequest request) throws IOException, InterruptedException {
        long timeoutNanos = request.timeout().orElse(defaultTimeout).toNanos();
        long startedAt = System.nanoTime();
        var client = HttpClient.newHttpClient();
        CompletableFuture<HttpResponse<String>> pending = null;

        try {
            // Java 22's request timeout stops at headers. This future includes the entire body.
            pending = client.sendAsync(request, HttpResponse.BodyHandlers.ofString());
            long remaining = Math.max(0, timeoutNanos - (System.nanoTime() - startedAt));
            var response = pending.get(remaining, TimeUnit.NANOSECONDS);
            return new GameHttpResult(response.statusCode(), response.body());
        } catch (TimeoutException e) {
            var timeout = new HttpTimeoutException("Timed out waiting for the complete HTTP response");
            timeout.initCause(e);
            throw timeout;
        } catch (ExecutionException e) {
            if (e.getCause() instanceof IOException cause) {
                throw cause;
            }

            throw new IOException("HTTP request failed", e.getCause());
        } finally {
            if (pending != null && !pending.isDone()) {
                pending.cancel(true);
            }

            // close() waits for completion and could defeat the timeout on an unfinished body.
            client.shutdownNow();
        }
    }
}
