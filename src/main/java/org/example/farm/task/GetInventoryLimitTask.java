package org.example.farm.task;

import org.example.gameHtmlParser.GameHtmlParser;
import org.example.gameHttp.GameHttpResult;
import org.example.stringParser.StringTemplate;
import org.example.worker.task.*;
import java.net.URI;

public record GetInventoryLimitTask() implements Task<Long> {
    private static final URI URL = URI.create("https://farmrpg.com/inventory.php");
    private static final String TEMPLATE = "you cannot have more than <strong>***</strong> of any";

    @Override
    public Long run(TaskContext context) {
        var request = context.requestBuilder(URL).GET().build();
        return context.request(request, false, this::parseResponse);
    }

    private Long parseResponse(GameHttpResult response) {
        var parsed = new GameHtmlParser<>(Long.class).tryGetValue(response,
                new StringTemplate(TEMPLATE), "(?s:.*?)");

        if (!parsed.success() || parsed.value() <= 0) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid inventory limit");
        }

        return parsed.value();
    }
}
