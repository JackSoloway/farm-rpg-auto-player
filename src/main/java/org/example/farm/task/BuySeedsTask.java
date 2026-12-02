package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import java.net.http.HttpRequest;
import java.util.Objects;

public record BuySeedsTask(CropDefinition crop, long quantity) implements Task<Long> {
    public BuySeedsTask {
        Objects.requireNonNull(crop);

        if (quantity <= 0) {
            throw new IllegalArgumentException("Purchase quantity must be positive");
        }
    }

    @Override
    public Long run(TaskContext context) {
        return context.request(buildRequest(context), true, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        // TODO: Set purchase URL/method, encoded seed ID and quantity, and Content-Type.
        // Build using context.requestBuilder(URI.create("...")); this adds session and timeout.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure BuySeedsTask request");
    }

    private Long parseResponse(GameHttpResult response) {
        // TODO: Confirm purchased quantity equals quantity; recognize insufficient money as GAME_REJECTED.
        // HTTP 200 alone is not confirmation. Use INVALID_RESPONSE for an unreadable body.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure BuySeedsTask response parser");
    }
}
