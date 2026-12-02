package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import java.net.http.HttpRequest;
import java.util.Objects;

public record SetSeedsTask(CropDefinition crop) implements Task<Boolean> {
    public SetSeedsTask {
        Objects.requireNonNull(crop);
    }

    @Override
    public Boolean run(TaskContext context) {
        return context.request(buildRequest(context), true, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        // TODO: Set seed-selection URL/method and encoded crop.plantingId().
        // Build using context.requestBuilder(URI.create("...")); this adds session and timeout.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure SetSeedsTask request");
    }

    private Boolean parseResponse(GameHttpResult response) {
        // TODO: Return true only after confirming the selected seeds; reject game errors.
        // HTTP 200 alone is not confirmation. Use INVALID_RESPONSE for an unreadable body.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure SetSeedsTask response parser");
    }
}
