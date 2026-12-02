package org.example.farm;

import org.example.farm.task.*;
import org.example.gameHttp.*;
import org.example.worker.task.*;
import org.junit.jupiter.api.Test;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpRequest;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import static org.junit.jupiter.api.Assertions.*;

class FarmHttpTasksTest {
    private final GameCookie cookie = new GameCookie("test=offline");
    private final CropDefinition crop = new CropDefinition(10, 20, "crop");

    @Test
    void taskBuildsRequestAndParsesInjectedHttpResponse() {
        var response = new GameHttpResult(200, "you cannot have more than <strong>1,234</strong> of any");
        var client = new StubGameHttpClient(response);
        var context = context(client);

        assertEquals(1234L, new GetInventoryLimitTask().execute(context).requireValue());
        assertEquals(1, client.requests().size());
        var request = client.requests().getFirst();
        assertEquals(URI.create("https://farmrpg.com/inventory.php"), request.uri());
        assertEquals("GET", request.method());
        assertEquals("test=offline", request.headers().firstValue("Cookie").orElseThrow());
        assertEquals(Duration.ofSeconds(20), request.timeout().orElseThrow());
    }

    @Test
    void stubReturnsSameSuppliedResultAndRecordsRequestsWithoutSending() throws Exception {
        var response = new GameHttpResult(302, "prepared redirect body");
        var stub = new StubGameHttpClient(response);
        var request = HttpRequest.newBuilder(URI.create("https://unused.invalid/action")).POST(
                HttpRequest.BodyPublishers.ofString("item=10")).build();
        assertSame(response, stub.send(request));
        assertSame(response, stub.send(request));
        assertEquals(List.of(request, request), stub.requests());
        assertThrows(UnsupportedOperationException.class, () -> stub.requests().clear());
    }

    @Test
    void allUnconfiguredTasksFailBeforeSending() {
        var stub = new StubGameHttpClient(new GameHttpResult(200, "must not be used"));
        var context = context(stub);
        Task<?>[] tasks = {new GetItemQuantityTask(10), new GetFarmStateTask(),
                new BuySeedsTask(crop, 2), new SetSeedsTask(crop),
                new PlantSeedsTask(crop, 2), new HarvestTask(crop)};

        for (var task : tasks) {
            var failure = assertInstanceOf(TaskResult.Failure.class, task.execute(context));
            assertEquals(TaskError.Code.NOT_CONFIGURED, failure.error().code());
            assertTrue(failure.error().message().contains("TODO:"));
        }

        assertTrue(stub.requests().isEmpty());
    }

    @Test
    void missingMalformedAndZeroLimitsAreFailures() {
        for (String body : List.of("<form>Login</form>",
                "you cannot have more than <strong>?</strong> of any",
                "you cannot have more than <strong>0</strong> of any")) {
            var context = context(new StubGameHttpClient(new GameHttpResult(200, body)));
            var failure = assertInstanceOf(TaskResult.Failure.class, new GetInventoryLimitTask().execute(context));
            assertEquals(TaskError.Code.INVALID_RESPONSE, failure.error().code());
        }
    }

    @Test
    void failedHttpStatusIsNotParsedAsSuccess() {
        var context = context(new StubGameHttpClient(new GameHttpResult(500,
                "you cannot have more than <strong>500</strong> of any")));
        var failure = assertInstanceOf(TaskResult.Failure.class, new GetInventoryLimitTask().execute(context));
        assertEquals(TaskError.Code.HTTP_ERROR, failure.error().code());
    }

    @Test
    void injectedTransportFailureStopsReadWithoutRetry() {
        var calls = new AtomicInteger();
        var context = context(request -> {
            calls.incrementAndGet();
            throw new IOException("offline");
        });

        var failure = assertInstanceOf(TaskResult.Failure.class, new GetInventoryLimitTask().execute(context));
        assertEquals(TaskError.Code.TRANSPORT_ERROR, failure.error().code());
        assertEquals(1, calls.get());
    }

    @Test
    void lostOrUnparseableMutationResponseHasUnknownOutcome() {
        List<GameHttpClient> clients = List.of(
                request -> { throw new IOException("response lost"); },
                new StubGameHttpClient(new GameHttpResult(500, "error")),
                new StubGameHttpClient(new GameHttpResult(200, "malformed")));

        for (var client : clients) {
            var context = context(client);
            var request = context.requestBuilder(URI.create("https://unused.invalid/action"))
                    .POST(HttpRequest.BodyPublishers.noBody()).build();
            Task<Long> mutation = ctx -> ctx.request(request, true, response -> {
                throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Missing confirmation");
            });

            var failure = assertInstanceOf(TaskResult.Failure.class, mutation.execute(context));
            assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
        }
    }

    @Test
    void confirmedGameRejectionIsPreserved() {
        var client = new StubGameHttpClient(new GameHttpResult(200, "insufficient money"));
        var context = context(client);
        var request = context.requestBuilder(URI.create("https://unused.invalid/buy")).build();
        Task<Boolean> mutation = ctx -> ctx.request(request, true, response -> {
            throw TaskFailureException.of(TaskError.Code.GAME_REJECTED, "Insufficient money");
        });

        var failure = assertInstanceOf(TaskResult.Failure.class, mutation.execute(context));
        assertEquals(TaskError.Code.GAME_REJECTED, failure.error().code());
        assertEquals(1, client.requests().size());
    }

    private TaskContext context(GameHttpClient client) {
        return new TaskContext(client, cookie, Duration.ZERO);
    }
}
