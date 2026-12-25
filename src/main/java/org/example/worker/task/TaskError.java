package org.example.worker.task;

public record TaskError(Code code, String message) {
    public enum Code {
        NOT_CONFIGURED,
        INSUFFICIENT_SEEDS,
        INVALID_RESPONSE,
        HTTP_ERROR,
        GAME_REJECTED,
        TRANSPORT_ERROR,
        ACTION_RESULT_UNKNOWN,
        CANCELLED,
        INTERNAL_ERROR
    }
}
