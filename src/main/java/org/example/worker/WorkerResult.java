package org.example.worker;

import org.example.worker.task.TaskError;
import java.util.Objects;

public record WorkerResult(Worker.State state, String reason, TaskError error) {
    public WorkerResult {
        Objects.requireNonNull(state);
        Objects.requireNonNull(reason);

        if (state == Worker.State.NEW || state == Worker.State.RUNNING
                || (state == Worker.State.COMPLETED) != (error == null)
                || (state == Worker.State.CANCELLED && error.code() != TaskError.Code.CANCELLED)) {
            throw new IllegalArgumentException("Invalid terminal worker result");
        }
    }

    public static WorkerResult completed(String reason) {
        return new WorkerResult(Worker.State.COMPLETED, reason, null);
    }

    public static WorkerResult failed(TaskError error) {
        Objects.requireNonNull(error);
        return new WorkerResult(error.code() == TaskError.Code.CANCELLED
                ? Worker.State.CANCELLED : Worker.State.FAILED, error.code().name(), error);
    }
}
