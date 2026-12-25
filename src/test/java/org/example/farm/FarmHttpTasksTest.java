package org.example.farm;

import org.example.farm.task.*;
import org.example.gameHttp.*;
import org.example.gameAuth.GameSession;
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
    private final CropDefinition crop = new CropDefinition(10, 20, "Peppers");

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
    void buySeedsReturnsRequestedQuantityOnSuccess() {
        var stub = new StubGameHttpClient(new GameHttpResult(200, "success"));
        var context = context(stub);

        assertEquals(2L, new BuySeedsTask(crop, 2).execute(context).requireValue());
        assertEquals(1, stub.requests().size());
        var request = stub.requests().getFirst();
        assertEquals(URI.create("https://farmrpg.com/worker.php?go=buyitem&id=20&qty=2"), request.uri());
        assertEquals("POST", request.method());
        assertEquals(0L, request.bodyPublisher().orElseThrow().contentLength());
        assertEquals("test=offline", request.headers().firstValue("Cookie").orElseThrow());
        assertEquals(Duration.ofSeconds(20), request.timeout().orElseThrow());
    }

    @Test
    void buySeedsDoesNotConfirmUnknownResponsesOrRetry() {
        for (String body : List.of("", "no access", "<html>success</html>", "unsuccessful")) {
            var stub = new StubGameHttpClient(new GameHttpResult(200, body));
            var failure = assertInstanceOf(TaskResult.Failure.class,
                    new BuySeedsTask(crop, 2).execute(context(stub)));

            assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
            assertEquals(1, stub.requests().size());
        }
    }

    @Test
    void buySeedsDoesNotAcceptSuccessBodyWithFailedHttpStatus() {
        var stub = new StubGameHttpClient(new GameHttpResult(500, "success"));
        var failure = assertInstanceOf(TaskResult.Failure.class,
                new BuySeedsTask(crop, 2).execute(context(stub)));

        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
        assertEquals(1, stub.requests().size());
    }

    @Test
    void setSeedsBuildsGetRequestAndAcceptsEmptyResponse() {
        var selectedCrop = new CropDefinition(11, 12, "unused");
        var stub = new StubGameHttpClient(new GameHttpResult(200, ""));

        assertTrue(new SetSeedsTask(selectedCrop).execute(context(stub)).requireValue());
        assertEquals(1, stub.requests().size());
        var request = stub.requests().getFirst();
        assertEquals("https", request.uri().getScheme());
        assertEquals("farmrpg.com", request.uri().getHost());
        assertEquals("/worker.php", request.uri().getPath());
        assertTrue(request.uri().getRawQuery().matches("go=setfarmseedcounts&cachebuster=[1-9][0-9]{3,5}&id=12"));
        assertEquals("GET", request.method());
        assertTrue(request.bodyPublisher().isEmpty());
        assertEquals("test=offline", request.headers().firstValue("Cookie").orElseThrow());
        assertEquals(Duration.ofSeconds(20), request.timeout().orElseThrow());
    }

    @Test
    void setSeedsUsesSeedItemIdInsteadOfPlantingIdentifier() {
        var selectedCrop = new CropDefinition(11, 20, "12 &other=value");
        var stub = new StubGameHttpClient(new GameHttpResult(200, ""));

        assertTrue(new SetSeedsTask(selectedCrop).execute(context(stub)).requireValue());
        assertTrue(stub.requests().getFirst().uri().getRawQuery()
                .matches("go=setfarmseedcounts&cachebuster=[1-9][0-9]{3,5}&id=20"));
    }

    @Test
    void setSeedsDoesNotConfirmUnexpectedBodiesOrRetry() {
        for (String body : List.of("success", "no access", "<html>Login</html>", " ", "\n")) {
            var stub = new StubGameHttpClient(new GameHttpResult(200, body));
            var failure = assertInstanceOf(TaskResult.Failure.class,
                    new SetSeedsTask(crop).execute(context(stub)));

            assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
            assertEquals(1, stub.requests().size());
        }
    }

    @Test
    void setSeedsDoesNotAcceptUnexpectedStatusWithEmptyBody() {
        for (int status : new int[]{204, 302, 403, 500}) {
            var stub = new StubGameHttpClient(new GameHttpResult(status, ""));
            var failure = assertInstanceOf(TaskResult.Failure.class,
                    new SetSeedsTask(crop).execute(context(stub)));

            assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
            assertEquals(1, stub.requests().size());
        }
    }

    @Test
    void setSeedsTreatsLostGetResponseAsUnknownMutationWithoutRetry() {
        var calls = new AtomicInteger();
        var context = context(request -> {
            calls.incrementAndGet();
            throw new IOException("response lost");
        });
        var failure = assertInstanceOf(TaskResult.Failure.class, new SetSeedsTask(crop).execute(context));

        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
        assertEquals(1, calls.get());
    }

    @Test
    void plantSeedsPostsAllPlotsAndParsesGrowthSeconds() {
        var stub = new StubGameHttpClient(new GameHttpResult(200, "Peppers|60"));
        var result = new PlantSeedsTask(crop, 2).execute(context(stub)).requireValue();

        assertEquals(new PlantingResult(2, 60), result);
        assertEquals(Duration.ofSeconds(60), result.growthTime());
        assertEquals(1, stub.requests().size());
        var request = stub.requests().getFirst();
        assertEquals(URI.create("https://farmrpg.com/worker.php?id=7654321&go=plantall"), request.uri());
        assertEquals("POST", request.method());
        assertEquals(0L, request.bodyPublisher().orElseThrow().contentLength());
        assertEquals("test=offline", request.headers().firstValue("Cookie").orElseThrow());
        assertEquals(Duration.ofSeconds(20), request.timeout().orElseThrow());
    }

    @Test
    void plantSeedsRequiresExactIdentifierWithoutRetry() {
        var cotton = new CropDefinition(254, 255, "Cotton");
        var stub = new StubGameHttpClient(new GameHttpResult(200, "Mega Cotton|34560"));
        var failure = assertInstanceOf(TaskResult.Failure.class,
                new PlantSeedsTask(cotton, 2).execute(context(stub)));

        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
        assertEquals(1, stub.requests().size());
    }

    @Test
    void plantSeedsWithoutIdentifierStillValidatesResponseFormat() {
        var unknown = new CropDefinition(254, 741, null);
        var task = new PlantSeedsTask(unknown, 2);
        var valid = new StubGameHttpClient(new GameHttpResult(200, "Mega Cotton|34560"));
        assertEquals(new PlantingResult(2, 34560), task.execute(context(valid)).requireValue());
        var invalid = new StubGameHttpClient(new GameHttpResult(200, "|34560"));
        var failure = assertInstanceOf(TaskResult.Failure.class, task.execute(context(invalid)));
        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
    }

    @Test
    void plantSeedsAcceptsInstantGrowth() {
        var stub = new StubGameHttpClient(new GameHttpResult(200, "Peppers|0"));

        assertEquals(new PlantingResult(2, 0),
                new PlantSeedsTask(crop, 2).execute(context(stub)).requireValue());
    }

    @Test
    void plantSeedsDoesNotConfirmMalformedResponsesOrRetry() {
        for (String body : List.of("", "success", "Peppers", "|60", " |60", "Peppers|",
                "Peppers|-1", "Peppers|1.5", "Peppers|60seconds", "Peppers|60|extra",
                "<html>Peppers|60</html>", "Peppers|9223372036854775808", "Peppers|9223372037")) {
            var stub = new StubGameHttpClient(new GameHttpResult(200, body));
            var failure = assertInstanceOf(TaskResult.Failure.class,
                    new PlantSeedsTask(crop, 2).execute(context(stub)));

            assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code(), body);
            assertEquals(1, stub.requests().size());
        }
    }

    @Test
    void plantSeedsDoesNotAcceptGrowthTimeWithFailedHttpStatus() {
        var stub = new StubGameHttpClient(new GameHttpResult(500, "Peppers|60"));
        var failure = assertInstanceOf(TaskResult.Failure.class,
                new PlantSeedsTask(crop, 2).execute(context(stub)));

        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
        assertEquals(1, stub.requests().size());
    }

    @Test
    void harvestPostsAllPlotsAndParsesCropQuantity() {
        var peppers = new CropDefinition(11, 20, "peppers");
        var stub = new StubGameHttpClient(new GameHttpResult(200, """
                {"result":"success","drops":{"11":{"name":"Peppers","img":"/img/items/8301.png","qty":8}}}
                """));

        assertEquals(new HarvestResult(8), new HarvestTask(peppers).execute(context(stub)).requireValue());
        assertEquals(1, stub.requests().size());
        var request = stub.requests().getFirst();
        assertEquals(URI.create("https://farmrpg.com/worker.php?id=7654321&go=harvestall"), request.uri());
        assertEquals("POST", request.method());
        assertEquals(0L, request.bodyPublisher().orElseThrow().contentLength());
        assertEquals("test=offline", request.headers().firstValue("Cookie").orElseThrow());
        assertEquals(Duration.ofSeconds(20), request.timeout().orElseThrow());
    }

    @Test
    void harvestCountsOnlyRequestedCropRegardlessOfDropOrder() {
        var stub = new StubGameHttpClient(new GameHttpResult(200, """
                {"drops":{"99":{"qty":100},"10":{"qty":8}},"result":"success"}
                """));

        assertEquals(new HarvestResult(8), new HarvestTask(crop).execute(context(stub)).requireValue());
    }

    @Test
    void harvestAcceptsZeroAndLongQuantities() {
        for (long quantity : new long[]{0, 3_000_000_000L, Long.MAX_VALUE}) {
            var body = "{\"result\":\"success\",\"drops\":{\"10\":{\"qty\":" + quantity + "}}}";
            var stub = new StubGameHttpClient(new GameHttpResult(200, body));

            assertEquals(new HarvestResult(quantity), new HarvestTask(crop).execute(context(stub)).requireValue());
        }
    }

    @Test
    void harvestDoesNotConfirmMalformedOrIncompleteResponsesOrRetry() {
        for (String body : List.of("", "success", "<html>Login</html>", "null", "[]", "{}",
                "{\"result\":\"error\",\"drops\":{\"10\":{\"qty\":8}}}",
                "{\"result\":\"success\"}",
                "{\"result\":\"success\",\"drops\":{}}",
                "{\"result\":\"success\",\"drops\":{\"11\":{\"qty\":8}}}",
                "{\"result\":\"success\",\"drops\":{\"10\":{}}}",
                "{\"result\":\"success\",\"drops\":{\"10\":{\"qty\":8}}",
                "{\"result\":\"success\",\"drops\":{\"10\":{\"qty\":8}}} {}",
                "{\"result\":\"success\",\"drops\":{\"10\":{\"qty\":8,\"qty\":9}}}")) {
            var stub = new StubGameHttpClient(new GameHttpResult(200, body));
            var failure = assertInstanceOf(TaskResult.Failure.class,
                    new HarvestTask(crop).execute(context(stub)));

            assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code(), body);
            assertEquals(1, stub.requests().size());
        }
    }

    @Test
    void harvestRejectsInvalidQuantities() {
        for (String quantity : List.of("-1", "1.5", "\"8\"", "null", "true", "{}", "[]", "9223372036854775808")) {
            var body = "{\"result\":\"success\",\"drops\":{\"10\":{\"qty\":" + quantity + "}}}";
            var stub = new StubGameHttpClient(new GameHttpResult(200, body));
            var failure = assertInstanceOf(TaskResult.Failure.class,
                    new HarvestTask(crop).execute(context(stub)));

            assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code(), quantity);
            assertEquals(1, stub.requests().size());
        }
    }

    @Test
    void harvestDoesNotAcceptSuccessBodyWithFailedHttpStatus() {
        var stub = new StubGameHttpClient(new GameHttpResult(500,
                "{\"result\":\"success\",\"drops\":{\"10\":{\"qty\":8}}}"));
        var failure = assertInstanceOf(TaskResult.Failure.class, new HarvestTask(crop).execute(context(stub)));

        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
        assertEquals(1, stub.requests().size());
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
        return new TaskContext(client, new GameSession("test-player", cookie, 1234567, 7654321),
                Duration.ZERO, Duration.ofSeconds(20));
    }
}
