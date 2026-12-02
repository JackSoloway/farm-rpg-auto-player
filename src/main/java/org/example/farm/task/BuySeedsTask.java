package org.example.farm.task;

import org.example.farm.*;
import org.example.worker.task.*;
import java.util.Objects;

public record BuySeedsTask(FarmGameClient client, CropDefinition crop, long quantity) implements Task<Long> {
    public BuySeedsTask {
        Objects.requireNonNull(client);
        Objects.requireNonNull(crop);

        if (quantity <= 0) {
            throw new IllegalArgumentException("Purchase quantity must be positive");
        }
    }

    @Override
    public Long run(TaskContext context) {
        return context.request(true, () -> {
            long purchased = client.buySeeds(context.cookie(), crop, quantity);

            if (purchased != quantity) {
                throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Full seed purchase was not confirmed");
            }

            return purchased;
        });
    }
}
