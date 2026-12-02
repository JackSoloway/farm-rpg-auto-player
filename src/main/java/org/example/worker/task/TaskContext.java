package org.example.worker.task;

import org.example.gameHttp.*;
import java.net.URI;
import java.net.http.HttpRequest;
import java.util.function.Function;
import java.io.IOException;
import java.time.Duration;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicBoolean;

/** A context belongs to one worker. Calls and waits run synchronously on its caller's thread. */
public class TaskContext {
    private final GameHttpClient client;
    private final GameCookie cookie;
    private final Duration requestDelay;
    private final WaitSupport time;
    private final AtomicBoolean cancelled = new AtomicBoolean();
    private final AtomicBoolean requesting = new AtomicBoolean();
    private boolean hasRequested;
    private long lastRequestEnd;

    public TaskContext(GameHttpClient client, GameCookie cookie, Duration requestDelay) {
        this(client, cookie, requestDelay, WaitSupport.system());
    }

    public TaskContext(GameHttpClient client, GameCookie cookie, Duration requestDelay, WaitSupport time) {
        this.client = Objects.requireNonNull(client);
        this.cookie = Objects.requireNonNull(cookie);
        this.requestDelay = Objects.requireNonNull(requestDelay);

        if (requestDelay.isNegative()) {
            throw new IllegalArgumentException("Negative request delay");
        }

        requestDelay.toNanos();
        this.time = Objects.requireNonNull(time);
    }

    public HttpRequest.Builder requestBuilder(URI uri) {
        return GameRequests.builder(uri, cookie, Duration.ofSeconds(20));
    }

    /** The task supplies the request and response parser; context only handles execution. */
    public <T> T request(HttpRequest request, boolean changesGame, Function<GameHttpResult, T> parser) {
        Objects.requireNonNull(request);
        Objects.requireNonNull(parser);

        return request(changesGame, () -> {
            var response = client.send(request);

            if (!response.success()) {
                throw TaskFailureException.of(TaskError.Code.HTTP_ERROR,
                        "Game returned HTTP " + response.statusCode());
            }

            return parser.apply(response);
        });
    }

    public GameCookie cookie() {
        return cookie;
    }

    public <T> T execute(Task<T> task) {
        return task.execute(this).requireValue();
    }

    public void cancel() {
        cancelled.set(true);
    }

    public void checkCancelled() {
        if (cancelled.get() || Thread.currentThread().isInterrupted()) {
            throw TaskFailureException.of(TaskError.Code.CANCELLED, "Worker cancelled");
        }
    }

    public void waitFor(Duration duration) {
        Objects.requireNonNull(duration);

        if (duration.isNegative()) {
            throw new IllegalArgumentException("Negative wait");
        }

        long remaining = duration.toNanos();
        long previous = time.nanoTime();
        checkCancelled();

        while (remaining > 0) {
            try {
                time.sleep(Duration.ofNanos(Math.min(remaining, 100_000_000L)));
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw TaskFailureException.of(TaskError.Code.CANCELLED, "Wait interrupted");
            }

            checkCancelled();
            long now = time.nanoTime();
            remaining -= Math.min(remaining, Math.max(0, now - previous));
            previous = now;
        }
    }

    /** No automatic retry, especially when a mutation may already have reached the game. */
    public <T> T request(boolean changesGame, Request<T> request) {
        if (!requesting.compareAndSet(false, true)) {
            throw new IllegalStateException("Only one request at a time is allowed");
        }

        try {
            checkCancelled();

            if (hasRequested) {
                long elapsed = Math.max(0, time.nanoTime() - lastRequestEnd);

                if (elapsed < requestDelay.toNanos()) {
                    waitFor(Duration.ofNanos(requestDelay.toNanos() - elapsed));
                }
            }

            checkCancelled();

            try {
                return Objects.requireNonNull(request.send());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw TaskFailureException.of(changesGame ? TaskError.Code.ACTION_RESULT_UNKNOWN
                        : TaskError.Code.CANCELLED, "Request interrupted");
            } catch (IOException e) {
                throw TaskFailureException.of(changesGame ? TaskError.Code.ACTION_RESULT_UNKNOWN
                        : TaskError.Code.TRANSPORT_ERROR, "Game request failed; no retry was sent");
            } catch (TaskFailureException e) {
                if (changesGame && (e.error().code() == TaskError.Code.INVALID_RESPONSE
                        || e.error().code() == TaskError.Code.HTTP_ERROR)) {
                    throw TaskFailureException.of(TaskError.Code.ACTION_RESULT_UNKNOWN,
                            "Game action could not be confirmed; no retry was sent");
                }

                throw e;
            } catch (RuntimeException e) {
                throw TaskFailureException.of(changesGame ? TaskError.Code.ACTION_RESULT_UNKNOWN
                        : TaskError.Code.INVALID_RESPONSE, "Game response could not be interpreted");
            } finally {
                hasRequested = true;
                lastRequestEnd = time.nanoTime();
            }
        } finally {
            requesting.set(false);
        }
    }

    @FunctionalInterface
    public interface Request<T> {
        T send() throws IOException, InterruptedException;
    }
}
