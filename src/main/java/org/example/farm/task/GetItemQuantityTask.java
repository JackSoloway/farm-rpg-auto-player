package org.example.farm.task;

import org.example.farm.FarmGameClient;
import org.example.worker.task.*;
import java.util.Objects;

public record GetItemQuantityTask(FarmGameClient client, long itemId) implements Task<Long> {
    public GetItemQuantityTask {
        Objects.requireNonNull(client);

        if (itemId <= 0) {
            throw new IllegalArgumentException("Invalid game item ID");
        }
    }

    @Override
    public Long run(TaskContext context) {
        long quantity = context.request(false, () -> client.itemQuantity(context.cookie(), itemId));

        if (quantity < 0) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Negative item quantity");
        }

        return quantity;
    }
}
