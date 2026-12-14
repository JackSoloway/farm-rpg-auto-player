package org.example.farm.task;

import org.example.farm.*;
import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpRequest;

public record HarvestTask(CropDefinition crop) implements Task<HarvestResult> {
    private static final JsonMapper JSON = JsonMapper.builder()
            .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
            .enable(DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY)
            .build();

    @Override
    public HarvestResult run(TaskContext context) {
        return context.request(buildRequest(context), true, this::parseResponse);
    }

    private HttpRequest buildRequest(TaskContext context) {
        return context.requestBuilder(
                URI.create("https://farmrpg.com/worker.php?id=" + context.farmId() + "&go=harvestall"))
                .POST(HttpRequest.BodyPublishers.noBody())
                .build();
    }

    private HarvestResult parseResponse(GameHttpResult response) {
        try {
            var body = JSON.readTree(response.body());

            if (!"success".equals(body.path("result").asString())) {
                throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Unrecognized harvest response");
            }

            var quantity = body.path("drops").path(Long.toString(crop.cropItemId())).path("qty");

            if (!quantity.isIntegralNumber() || !quantity.canConvertToLong() || quantity.longValue() < 0) {
                throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid harvested crop quantity");
            }

            return new HarvestResult(quantity.longValue());
        } catch (JacksonException e) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid harvest JSON");
        }
    }
}
