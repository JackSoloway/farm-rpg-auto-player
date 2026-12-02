package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import java.net.http.HttpRequest;

public record GetFarmStateTask() implements Task<FarmState> {
    @Override
    public FarmState run(TaskContext context) {
        return context.request(buildRequest(context), false, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        // TODO: Set the farm URL and method.
        // Build using context.requestBuilder(URI.create("...")); this adds session and timeout.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure GetFarmStateTask request");
    }

    private FarmState parseResponse(GameHttpResult response) {
        // TODO: Parse total/free plots and occupied crop IDs with existing parsers.
        // HTTP 200 alone is not confirmation. Use INVALID_RESPONSE for an unreadable body.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure GetFarmStateTask response parser");
    }
}
