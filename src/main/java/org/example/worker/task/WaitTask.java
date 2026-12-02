package org.example.worker.task;

import java.time.Duration;
import java.util.Objects;

public record WaitTask(Duration duration) implements Task<Boolean> {
    public WaitTask {
        Objects.requireNonNull(duration);

        if (duration.isNegative()) {
            throw new IllegalArgumentException("Negative wait");
        }

        duration.toNanos();
    }

    @Override
    public Boolean run(TaskContext context) {
        context.waitFor(duration);
        return true;
    }
}
