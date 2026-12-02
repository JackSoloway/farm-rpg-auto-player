package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import java.net.http.HttpRequest;

public record GetItemQuantityTask(long itemId) implements Task<Long> {
    public GetItemQuantityTask {
        if (itemId <= 0) {
            throw new IllegalArgumentException("Invalid game item ID");
        }
    }

    @Override
    public Long run(TaskContext context) {
        return context.request(buildRequest(context), false, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        // TODO: Set URL/method and encode itemId in the request.
        // Build using context.requestBuilder(URI.create("...")); this adds session and timeout.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure GetItemQuantityTask request");
    }

    private Long parseResponse(GameHttpResult response) {
        // TODO: Parse quantity with existing GameHtmlParser; distinguish confirmed zero from missing data.
        // HTTP 200 alone is not confirmation. Use INVALID_RESPONSE for an unreadable body.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure GetItemQuantityTask response parser");
    }
}
