package org.example.farm;

import org.example.gameHtmlParser.GameHtmlParser;
import org.example.gameHttp.GameHttpResult;
import org.example.stringParser.StringTemplate;
import org.example.utils.GamePageURI;
import org.example.worker.task.TaskError;
import org.example.worker.task.TaskFailureException;

import java.net.URI;
import java.time.Duration;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;

/** All unknown game details live here. Unconfigured operations fail BEFORE sending HTTP. */
public class FarmGameProtocol {
    public Request<Long> inventoryLimit() {
        return new Request<>(GamePageURI.INVENTORY_URI, Method.GET, "", Map.of(), Duration.ofSeconds(20),
                response -> {
                    long limit = requiredLong(response, "you cannot have more than <strong>***</strong> of any");

                    if (limit <= 0) {
                        throw invalid("Inventory limit must be positive");
                    }

                    return limit;
                });
    }

    public Request<Long> itemQuantity(long itemId) {
        // TODO: Set the URL/method/parameters and response template for this game item ID.
        // TODO: Distinguish confirmed absence (zero) from missing/malformed inventory data.
        throw missing("itemQuantity");
    }

    public Request<FarmState> farmState() {
        // TODO: Set the farm URL and parse total/free plots and occupied crop item IDs using existing parsers.
        throw missing("farmState");
    }

    public Request<Long> buySeeds(CropDefinition crop, long quantity) {
        // TODO: Set the purchase URL/method, encoded parameters, headers and body parser.
        // Return the CONFIRMED number purchased. Recognize insufficient money / locked seeds as GAME_REJECTED.
        throw missing("buySeeds");
    }

    public Request<FarmGameClient.Confirmation> setSeeds(CropDefinition crop) {
        // TODO: Set the seed-selection request using crop.plantingId() and validate game confirmation.
        throw missing("setSeeds");
    }

    public Request<PlantingResult> plant(CropDefinition crop, int plots) {
        // TODO: Set the planting request and parse actual planted plots and GUARANTEED readiness seconds.
        // TODO: Confirm the seed cost per plot. The worker currently allocates one seed per free plot.
        // Do not infer growth time or accept a generic HTTP 200 as confirmation.
        throw missing("plant");
    }

    public Request<HarvestResult> harvest(CropDefinition crop) {
        // TODO: Set the harvest request and parse the confirmed credited amount and release of the plots.
        // TODO: Recognize a full-inventory harvest that clears plots, even if zero items were credited.
        // Do not infer credited harvest from a before/after inventory delta.
        throw missing("harvest");
    }

    /** Uses the project's existing parser; no new HTML parsing framework. */
    protected static long requiredLong(GameHttpResult response, String template) {
        var parsed = new GameHtmlParser<>(Long.class).tryGetValue(response,
                new StringTemplate(template), "(?s:.*?)");

        if (!parsed.success() || parsed.value() < 0) {
            throw invalid("Required nonnegative number missing");
        }

        return parsed.value();
    }

    protected static TaskFailureException missing(String operation) {
        return TaskFailureException.of(TaskError.Code.NOT_CONFIGURED,
                "TODO: Configure FarmGameProtocol." + operation);
    }

    protected static TaskFailureException invalid(String message) {
        return TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, message);
    }

    public enum Method {
        GET,
        POST
    }

    public record Request<T>(URI uri, Method method, String body, Map<String, String> headers,
                             Duration timeout, Function<GameHttpResult, T> parser) {
        public Request {
            Objects.requireNonNull(uri);
            Objects.requireNonNull(method);
            Objects.requireNonNull(body);
            headers = Map.copyOf(headers);
            Objects.requireNonNull(timeout);
            Objects.requireNonNull(parser);

            if (timeout.isZero() || timeout.isNegative()) {
                throw new IllegalArgumentException("Invalid timeout");
            }
        }
    }
}
