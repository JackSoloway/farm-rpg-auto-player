package org.example.worker.task;

public sealed interface TaskResult<T> {
    default T requireValue() {
        return switch (this) {
            case Success<T> success -> success.value();
            case Failure<T> failure -> throw new TaskFailureException(failure.error());
        };
    }

    record Success<T>(T value) implements TaskResult<T> {
    }

    record Failure<T>(TaskError error) implements TaskResult<T> {
    }
}
