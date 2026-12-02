package org.example.worker.task;

/** Internal propagation of a typed failure through composite tasks. */
public final class TaskFailureException extends RuntimeException {
    private final TaskError error;

    public TaskFailureException(TaskError error) {
        super(error.message());
        this.error = error;
    }

    public TaskError error() {
        return error;
    }

    public static TaskFailureException of(TaskError.Code code, String message) {
        return new TaskFailureException(new TaskError(code, message));
    }
}
