package org.example.farm.task;

import org.example.farm.*;
import org.example.worker.task.*;
import java.util.Objects;

public record GetFarmStateTask(FarmGameClient client) implements Task<FarmState> {
    public GetFarmStateTask {
        Objects.requireNonNull(client);
    }

    @Override
    public FarmState run(TaskContext context) {
        return context.request(false, () -> client.farmState(context.cookie()));
    }
}
