package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import java.net.http.HttpRequest;
import java.util.Objects;

public record HarvestTask(CropDefinition crop) implements Task<HarvestResult> {
    public HarvestTask {
        Objects.requireNonNull(crop);
    }

    @Override
    public HarvestResult run(TaskContext context) {
        return context.request(buildRequest(context), true, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        // TODO: Set harvest URL/method and encoded parameters.
        // Build using context.requestBuilder(URI.create("...")); this adds session and timeout.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure HarvestTask request");
    }

    private HarvestResult parseResponse(GameHttpResult response) {
        // TODO: Confirm plots were cleared and parse credited items, including zero at capacity; never infer an inventory delta.
        // HTTP 200 alone is not confirmation. Use INVALID_RESPONSE for an unreadable body.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure HarvestTask response parser");
    }
}
