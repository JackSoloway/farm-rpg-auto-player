package org.example.farm.task;

import org.example.farm.*;
import org.example.worker.task.*;
import java.time.Duration;
import java.util.Objects;

/** Waits for somebody else to clear pre-existing crops, regardless of their ripeness. */
public record WaitForFarmAvailableTask(FarmState initialState,
                                      Duration pollInterval) implements Task<FarmState> {
    public WaitForFarmAvailableTask {
        Objects.requireNonNull(initialState);
        Objects.requireNonNull(pollInterval);

        if (pollInterval.isZero() || pollInterval.isNegative()) {
            throw new IllegalArgumentException("Invalid poll interval");
        }

        pollInterval.toNanos();
    }

    @Override
    public FarmState run(TaskContext context) {
        var state = initialState;

        while (!state.available()) {
            if (state.totalPlots() == 0) {
                throw TaskFailureException.of(TaskError.Code.GAME_REJECTED, "No planting plots are available");
            }

            context.execute(new WaitTask(pollInterval));
            state = context.execute(new GetFarmStateTask());
        }

        return state;
    }
}
