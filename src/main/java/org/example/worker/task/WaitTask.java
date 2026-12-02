package org.example.worker.task;

import java.time.Duration;

public record WaitTask(Duration duration) implements Task<Boolean> {
    public WaitTask {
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
