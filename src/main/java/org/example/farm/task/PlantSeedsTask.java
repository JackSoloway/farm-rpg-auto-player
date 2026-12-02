package org.example.farm.task;

import org.example.farm.*;
import org.example.worker.task.*;
import java.util.Objects;

public record PlantSeedsTask(FarmGameClient client, CropDefinition crop, int plots) implements Task<PlantingResult> {
    public PlantSeedsTask {
        Objects.requireNonNull(client);
        Objects.requireNonNull(crop);

        if (plots <= 0) {
            throw new IllegalArgumentException("Planting plots must be positive");
        }
    }

    @Override
    public PlantingResult run(TaskContext context) {
        return context.request(true, () -> client.plant(context.cookie(), crop, plots));
    }
}
