package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import java.net.http.HttpRequest;
import java.util.Objects;

public record PlantSeedsTask(CropDefinition crop, int plots) implements Task<PlantingResult> {
    public PlantSeedsTask {
        Objects.requireNonNull(crop);

        if (plots <= 0) {
            throw new IllegalArgumentException("Planting plots must be positive");
        }
    }

    @Override
    public PlantingResult run(TaskContext context) {
        return context.request(buildRequest(context), true, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        // TODO: Set planting URL/method and encoded parameters. Confirm one seed per plot.
        // Build using context.requestBuilder(URI.create("...")); this adds session and timeout.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure PlantSeedsTask request");
    }

    private PlantingResult parseResponse(GameHttpResult response) {
        // TODO: Parse actual planted plots and GUARANTEED readiness seconds; never guess the duration.
        // HTTP 200 alone is not confirmation. Use INVALID_RESPONSE for an unreadable body.
        throw TaskFailureException.of(TaskError.Code.NOT_CONFIGURED, "TODO: Configure PlantSeedsTask response parser");
    }
}
