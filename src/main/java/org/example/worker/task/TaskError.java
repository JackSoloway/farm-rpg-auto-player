package org.example.worker.task;

import java.util.Objects;

public record TaskError(Code code, String message) {
    public TaskError {
        Objects.requireNonNull(code);
        Objects.requireNonNull(message);
    }

    public enum Code {
        NOT_CONFIGURED,
        INVALID_RESPONSE,
        HTTP_ERROR,
        GAME_REJECTED,
        TRANSPORT_ERROR,
        ACTION_RESULT_UNKNOWN,
        CANCELLED,
        INTERNAL_ERROR
    }
}
