package org.example.worker.task;

import org.example.gameHttp.*;
import org.example.gameAuth.GameSession;
import org.jspecify.annotations.Nullable;
import java.net.URI;
import java.net.http.HttpRequest;
import java.util.function.Function;
import java.io.IOException;
import java.time.Duration;

/** A context belongs to one worker and is used only on its caller's thread, including cancellation. */
public class TaskContext {
    private final GameHttpClient client;
    private final GameCookie cookie;
    @Nullable
    private final Long farmId;
    private final Duration requestDelay;
    private final Duration timeout;
    private final WaitSupport time;
    private boolean cancelled;
    private boolean hasRequested;
    private long lastRequestEnd;

    public TaskContext(GameHttpClient client, GameCookie cookie, Long farmId, Duration requestDelay, Duration timeout) {
        this(client, cookie, farmId, requestDelay, timeout, WaitSupport.system());
    }

    public TaskContext(GameHttpClient client, GameCookie cookie, Duration requestDelay, Duration timeout) {
        this(client, cookie, requestDelay, timeout, WaitSupport.system());
    }

    public TaskContext(GameHttpClient client, GameCookie cookie, Duration requestDelay, Duration timeout, WaitSupport time) {
        this(client, cookie, null, requestDelay, timeout, time);
    }

    public TaskContext(GameHttpClient client, GameSession session, Duration requestDelay, Duration timeout) {
        this(client, session, requestDelay, timeout, WaitSupport.system());
    }

    public TaskContext(GameHttpClient client, GameSession session, Duration requestDelay, Duration timeout, WaitSupport time) {
        this(client, session.getCookie(), session.getFarmId(), requestDelay, timeout, time);
    }

    private TaskContext(GameHttpClient client, GameCookie cookie, @Nullable Long farmId,
                        Duration requestDelay, Duration timeout, WaitSupport time) {
        this.client = client;
        this.cookie = cookie;
        this.farmId = farmId;
        this.requestDelay = requestDelay;

        if (requestDelay.isNegative()) {
            throw new IllegalArgumentException("Negative request delay");
        }

        requestDelay.toNanos();
        this.time = time;

        if (timeout.isZero() || timeout.isNegative()) {
            throw new IllegalArgumentException("Timeout must be positive");
        }

        this.timeout = timeout;
    }

    public HttpRequest.Builder requestBuilder(URI uri) {
        return GameRequests.builder(uri, cookie, timeout);
    }

    public HttpRequest.Builder requestBuilder(URI uri, Duration timeout) {
        return GameRequests.builder(uri, cookie, timeout);
    }

    /** The task supplies the request and response parser; context only handles execution. */
    public <T> T request(HttpRequest request, boolean changesGame, Function<GameHttpResult, T> parser) {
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

    public long farmId() {
        if (farmId == null || farmId <= 0) {
            throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED,
                    "Missing farm ID; log in again and create TaskContext from GameSession");
        }

        return farmId;
    }

    public Duration timeout() {
        return timeout;
    }

    public <T> T execute(Task<T> task) {
        return task.execute(this).requireValue();
    }

    public void cancel() {
        cancelled = true;
    }

    public void checkCancelled() {
        if (cancelled || Thread.currentThread().isInterrupted()) {
            throw TaskFailureException.of(TaskError.Code.CANCELLED, "Worker cancelled");
        }
    }

    public void waitFor(Duration duration) {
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
        checkCancelled();

        if (hasRequested) {
            long elapsed = Math.max(0, time.nanoTime() - lastRequestEnd);

            if (elapsed < requestDelay.toNanos()) {
                waitFor(Duration.ofNanos(requestDelay.toNanos() - elapsed));
            }
        }

        checkCancelled();

        try {
            return request.send();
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
    }

    @FunctionalInterface
    public interface Request<T> {
        T send() throws IOException, InterruptedException;
    }
}
