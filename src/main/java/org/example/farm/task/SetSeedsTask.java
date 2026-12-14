package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;

import java.net.URI;
import java.net.http.HttpRequest;
import java.util.concurrent.ThreadLocalRandom;

public record SetSeedsTask(CropDefinition crop) implements Task<Boolean> {
    @Override
    public Boolean run(TaskContext context) {
        return context.request(buildRequest(context), true, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        int cachebuster = ThreadLocalRandom.current().nextInt(1_000, 1_000_000);
        return context.requestBuilder(
                URI.create("https://farmrpg.com/worker.php?go=setfarmseedcounts&cachebuster="
                        + cachebuster + "&id=" + crop.seedItemId()))
                .GET()
                .build();
    }

    private Boolean parseResponse(GameHttpResult response) {
        // The observed seed-selection endpoint returns HTTP 200 with an empty body.
        if (response.statusCode() == 200 && "".equals(response.body())) {
            return true;
        }

        throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Unrecognized seed selection response");
    }
}
