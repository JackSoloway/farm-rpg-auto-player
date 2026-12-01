package org.example.farm;

import org.example.gameHttp.*;
import org.example.worker.task.TaskError;
import org.example.worker.task.TaskFailureException;
import java.io.IOException;
import java.util.Objects;

public final class HttpFarmGameClient implements FarmGameClient {
    private final FarmGameProtocol protocol;
    private final Transport transport;

    public HttpFarmGameClient(FarmGameProtocol protocol) {
        this(protocol, (request, cookie) -> switch (request.method()) {
            case GET -> new GameHttpClientGet(request.uri(), cookie, request.timeout(), request.headers()).send();
            case POST -> new GameHttpClientPost(request.uri(), cookie, request.body(),
                    request.timeout(), request.headers()).send();
        });
    }

    public HttpFarmGameClient(FarmGameProtocol protocol, Transport transport) {
        this.protocol = Objects.requireNonNull(protocol);
        this.transport = Objects.requireNonNull(transport);
    }

    @Override
    public long inventoryLimit(GameCookie cookie) throws IOException, InterruptedException {
        return exchange(protocol.inventoryLimit(), cookie);
    }

    @Override
    public long itemQuantity(GameCookie cookie, long itemId) throws IOException, InterruptedException {
        return exchange(protocol.itemQuantity(itemId), cookie);
    }

    @Override
    public FarmState farmState(GameCookie cookie) throws IOException, InterruptedException {
        return exchange(protocol.farmState(), cookie);
    }

    @Override
    public long buySeeds(GameCookie cookie, CropDefinition crop, long quantity) throws IOException, InterruptedException {
        return exchange(protocol.buySeeds(crop, quantity), cookie);
    }

    @Override
    public Confirmation setSeeds(GameCookie cookie, CropDefinition crop) throws IOException, InterruptedException {
        return exchange(protocol.setSeeds(crop), cookie);
    }

    @Override
    public PlantingResult plant(GameCookie cookie, CropDefinition crop, int plots) throws IOException, InterruptedException {
        return exchange(protocol.plant(crop, plots), cookie);
    }

    @Override
    public HarvestResult harvest(GameCookie cookie, CropDefinition crop) throws IOException, InterruptedException {
        return exchange(protocol.harvest(crop), cookie);
    }

    private <T> T exchange(FarmGameProtocol.Request<T> request, GameCookie cookie)
            throws IOException, InterruptedException {
        var response = transport.send(request, cookie);

        if (!response.success()) {
            throw TaskFailureException.of(TaskError.Code.HTTP_ERROR, "Game returned HTTP " + response.statusCode());
        }

        try {
            return Objects.requireNonNull(request.parser().apply(response));
        } catch (TaskFailureException e) {
            throw e;
        } catch (RuntimeException e) {
            // Do not include response bodies or parser exception messages: they may contain session data.
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Unable to parse game response");
        }
    }

    @FunctionalInterface
    public interface Transport {
        GameHttpResult send(FarmGameProtocol.Request<?> request, GameCookie cookie)
                throws IOException, InterruptedException;
    }
}
