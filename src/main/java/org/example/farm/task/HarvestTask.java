package org.example.farm.task;

import org.example.farm.*;
import org.example.worker.task.*;
import java.util.Objects;

public record HarvestTask(FarmGameClient client, CropDefinition crop) implements Task<HarvestResult> {
    public HarvestTask {
        Objects.requireNonNull(client);
        Objects.requireNonNull(crop);
    }

    @Override
    public HarvestResult run(TaskContext context) {
        return context.request(true, () -> client.harvest(context.cookie(), crop));
    }
}
