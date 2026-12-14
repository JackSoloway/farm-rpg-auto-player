package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;

import java.net.URI;
import java.net.http.HttpRequest;

public record BuySeedsTask(CropDefinition crop, long quantity) implements Task<Long> {
    private final static String seedItemIdKey = "[seedItemId]";
    private final static String quantityKey = "[quantity]";

    private final static String successfulResponseBody = "success";

    public BuySeedsTask {
        if (quantity <= 0) {
            throw new IllegalArgumentException("Purchase quantity must be positive");
        }
    }

    @Override
    public Long run(TaskContext context) {
        return context.request(buildRequest(context), true, this::parseResponse);
    }

    HttpRequest buildRequest(TaskContext context) {
        return context.requestBuilder(
                URI.create("https://farmrpg.com/worker.php?go=buyitem&id=[seedItemId]&qty=[quantity]"
                        .replace(seedItemIdKey, Long.toString(crop.seedItemId()))
                        .replace(quantityKey, Long.toString(quantity))))
                .POST(HttpRequest.BodyPublishers.noBody())
                .build();
    }

    private Long parseResponse(GameHttpResult response) {
        if (successfulResponseBody.equals(response.body())) {
            return quantity;
        }

        throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Unrecognized seed purchase response");
    }
}
