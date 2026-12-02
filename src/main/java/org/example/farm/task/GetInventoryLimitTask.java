package org.example.farm.task;

import org.example.farm.FarmGameClient;
import org.example.worker.task.*;
import java.util.Objects;

public record GetInventoryLimitTask(FarmGameClient client) implements Task<Long> {
    public GetInventoryLimitTask {
        Objects.requireNonNull(client);
    }

    @Override
    public Long run(TaskContext context) {
        long limit = context.request(false, () -> client.inventoryLimit(context.cookie()));

        if (limit <= 0) {
            throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Invalid inventory limit");
        }

        return limit;
    }
}
