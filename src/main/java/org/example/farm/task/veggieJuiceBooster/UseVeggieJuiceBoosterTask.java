package org.example.farm.task.veggieJuiceBooster;

import org.example.gameHttp.GameHttpResult;
import org.example.worker.task.*;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpRequest;

public record UseVeggieJuiceBoosterTask(VeggieJuiceBoosterTaskSettings settings) implements Task<Boolean> {
    private static final String quantityKey = "[quantity]";
    private static final String farmIdKey = "[farmId]";
    private static final JsonMapper JSON = JsonMapper.builder()
            .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS)
            .enable(DeserializationFeature.FAIL_ON_READING_DUP_TREE_KEY)
            .build();

    @Override
    public Boolean run(TaskContext context) {
        long quantity = context.execute(new GetItemQuantityTask(settings.itemId()));

        if (quantity < settings.amountToUse()) {
            return false;
        }

        return context.request(buildRequest(context, settings), true, this::parseResponse);
    }

    HttpRequest buildRequest(TaskContext context, VeggieJuiceBoosterTaskSettings settings) {
        return context.requestBuilder(
                        URI.create("https://farmrpg.com/worker.php?amt=[quantity]&farm=[farmId]&response=json&go=usevjuice"
                                .replace(quantityKey, Long.toString(settings.amountToUse()))
                                .replace(farmIdKey, Long.toString(context.farmId()))))
                .POST(HttpRequest.BodyPublishers.noBody())
                .build();
    }

    private boolean parseResponse(GameHttpResult response) {
        try {
            var body = JSON.readTree(response.body());
            return "success".equals(body.path("status").asString());
        } catch (JacksonException e) {
            return false;
        }
    }
}
