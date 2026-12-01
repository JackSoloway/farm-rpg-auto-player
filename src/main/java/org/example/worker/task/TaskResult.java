package org.example.worker.task;

import java.util.Objects;

public sealed interface TaskResult<T> {
    default T requireValue() {
        return switch (this) {
            case Success<T> success -> success.value();
            case Failure<T> failure -> throw new TaskFailureException(failure.error());
        };
    }

    record Success<T>(T value) implements TaskResult<T> {
        public Success {
            Objects.requireNonNull(value);
        }
    }

    record Failure<T>(TaskError error) implements TaskResult<T> {
        public Failure {
            Objects.requireNonNull(error);
        }
    }
}
