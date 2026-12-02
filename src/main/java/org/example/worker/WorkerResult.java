package org.example.worker;

import org.example.worker.task.TaskError;

public record WorkerResult(Worker.State state, CompletionReason reason, TaskError error) {
    public WorkerResult {
        boolean valid = switch (state) {
            case COMPLETED -> error == null
                    && (reason == CompletionReason.TARGET_REACHED || reason == CompletionReason.INVENTORY_FULL);
            case FAILED -> reason == CompletionReason.ERROR && error != null
                    && error.code() != TaskError.Code.CANCELLED;
            case CANCELLED -> reason == CompletionReason.CANCELLED && error != null
                    && error.code() == TaskError.Code.CANCELLED;
            case NEW, RUNNING -> false;
        };

        if (!valid) {
            throw new IllegalArgumentException("Invalid terminal worker result");
        }
    }

    public static WorkerResult completed(CompletionReason reason) {
        return new WorkerResult(Worker.State.COMPLETED, reason, null);
    }

    public static WorkerResult failed(TaskError error) {
        if (error.code() == TaskError.Code.CANCELLED) {
            return new WorkerResult(Worker.State.CANCELLED, CompletionReason.CANCELLED, error);
        }

        return new WorkerResult(Worker.State.FAILED, CompletionReason.ERROR, error);
    }
}
