package org.example.farm.task;

import org.example.farm.*;
import org.example.worker.task.*;
import java.util.Objects;

public record SetSeedsTask(FarmGameClient client, CropDefinition crop) implements Task<FarmGameClient.Confirmation> {
    public SetSeedsTask {
        Objects.requireNonNull(client);
        Objects.requireNonNull(crop);
    }

    @Override
    public FarmGameClient.Confirmation run(TaskContext context) {
        return context.request(true, () -> client.setSeeds(context.cookie(), crop));
    }
}
