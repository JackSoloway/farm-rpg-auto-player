package org.example.farm;

import org.example.farm.task.*;
import org.example.gameHttp.*;
import org.example.worker.task.*;
import org.junit.jupiter.api.Test;
import java.net.URI;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import static org.junit.jupiter.api.Assertions.*;

class HttpFarmGameClientTest {
    private final GameCookie cookie = new GameCookie("test=offline");
    private final TaskContext context = new TaskContext(cookie, Duration.ZERO);
    private final CropDefinition crop = new CropDefinition(10, 20, "crop");

    @Test
    void allUnknownOperationsFailBeforeTransportIsCalled() {
        var calls = new AtomicInteger();

        var client = new HttpFarmGameClient(new FarmGameProtocol(), (request, session) -> {
            calls.incrementAndGet();
            throw new AssertionError("Unconfigured operation must not use transport");
        });

        Task<?>[] tasks = { new GetItemQuantityTask(client, 10), new GetFarmStateTask(client),
                new BuySeedsTask(client, crop, 2), new SetSeedsTask(client, crop),
                new PlantSeedsTask(client, crop, 2), new HarvestTask(client, crop) };

        for (var task : tasks) {
            var result = assertInstanceOf(TaskResult.Failure.class, task.execute(context));
            assertEquals(TaskError.Code.NOT_CONFIGURED, result.error().code());
            assertTrue(result.error().message().contains("TODO:"));
        }

        assertEquals(0, calls.get());
    }

    @Test
    void existingInventoryTemplateUsesExistingNumberParser() {
        var client = clientReturning(200, "you cannot have more than <strong>1,234</strong> of any");
        assertEquals(1234L, new GetInventoryLimitTask(client).execute(context).requireValue());
    }

    @Test
    void missingMalformedAndZeroLimitsAreFailuresNotZeroStock() {
        for (String body : new String[]{"<form>Login</form>",
                "you cannot have more than <strong>?</strong> of any",
                "you cannot have more than <strong>0</strong> of any"}) {
            var failure = assertInstanceOf(TaskResult.Failure.class,
                    new GetInventoryLimitTask(clientReturning(200, body)).execute(context));
            assertEquals(TaskError.Code.INVALID_RESPONSE, failure.error().code());
        }
    }

    @Test
    void httpErrorIsNotParsedAsSuccessfulInventory() {
        var result = new GetInventoryLimitTask(clientReturning(500,
                "you cannot have more than <strong>500</strong> of any")).execute(context);
        assertEquals(TaskError.Code.HTTP_ERROR, assertInstanceOf(TaskResult.Failure.class, result).error().code());
    }

    @Test
    void unparseableMutationResponseHasUnknownOutcome() {
        var protocol = new FarmGameProtocol() {
            @Override
            public Request<PlantingResult> plant(CropDefinition crop, int plots) {
                return new Request<>(URI.create("https://unused.invalid"), Method.POST, "", Map.of(),
                        Duration.ofSeconds(10), response -> new PlantingResult(plots, requiredLong(response, "seconds=***;")));
            }
        };

        var client = new HttpFarmGameClient(protocol, (request, session) -> new GameHttpResult(200, "unexpected body"));
        var failure = assertInstanceOf(TaskResult.Failure.class, new PlantSeedsTask(client, crop, 2).execute(context));
        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, failure.error().code());
    }

    private HttpFarmGameClient clientReturning(int status, String body) {
        return new HttpFarmGameClient(new FarmGameProtocol(), (request, session) -> {
            assertSame(cookie, session);
            return new GameHttpResult(status, body);
        });
    }
}
