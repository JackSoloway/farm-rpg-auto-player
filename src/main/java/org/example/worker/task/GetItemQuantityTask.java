package org.example.worker.task;

import org.example.gameHtmlParser.GameHtmlParser;
import org.example.gameHttp.GameHttpResult;
import org.example.stringParser.StringTemplate;

import java.net.URI;
import java.net.http.HttpRequest;

public record GetItemQuantityTask(long itemId) implements Task<Long> {
    private final static String itemIdKey = "[itemId]";
    private static final String TEMPLATE = ">*** on hand<";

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
        return context.requestBuilder(
                URI.create("https://farmrpg.com/item.php?id=[itemId]"
                        .replace(itemIdKey, Long.toString(itemId))))
                .GET()
                .build();
    }

    private Long parseResponse(GameHttpResult response) {
        var parsed = new GameHtmlParser<>(Long.class).tryGetValue(response,
                new StringTemplate(TEMPLATE), "[0-9][0-9.,]*");

        if (!parsed.success() || parsed.value() < 0) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid item quantity");
        }

        return parsed.value();
    }
}
