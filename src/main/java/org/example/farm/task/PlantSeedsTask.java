package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;

import java.net.URI;
import java.net.http.HttpRequest;
import java.util.regex.Pattern;

public record PlantSeedsTask(CropDefinition crop, int plots) implements Task<PlantingResult> {
    private static final Pattern PLANTING_RESPONSE = Pattern.compile("([^|<>\\r\\n]+)\\|([0-9]+)");

    public PlantSeedsTask {
        if (plots <= 0) {
            throw new IllegalArgumentException("Planting plots must be positive");
        }
    }

    @Override
    public PlantingResult run(TaskContext context) {
        return context.request(buildRequest(context), true, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        return context.requestBuilder(
                URI.create("https://farmrpg.com/worker.php?id=" + context.farmId() + "&go=plantall"))
                .POST(HttpRequest.BodyPublishers.noBody())
                .build();
    }

    private PlantingResult parseResponse(GameHttpResult response) {
        var matcher = PLANTING_RESPONSE.matcher(response.body());

        if (!matcher.matches() || matcher.group(1).isBlank()) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid seed planting response");
        }

        if (crop.plantingId() != null && !crop.plantingId().equals(matcher.group(1))) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Unexpected planting identifier");
        }

        try {
            long readyAfterSeconds = Long.parseLong(matcher.group(2));
            return new PlantingResult(plots, readyAfterSeconds);
        } catch (NumberFormatException | ArithmeticException e) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid crop growth time");
        }
    }
}
