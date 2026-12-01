package org.example.worker.task;

@FunctionalInterface
public interface Task<T> {
    /** Implementations compose tasks via execute(context).requireValue(). */
    T run(TaskContext context);

    default TaskResult<T> execute(TaskContext context) {
        try {
            context.checkCancelled();
            return new TaskResult.Success<>(run(context));
        } catch (TaskFailureException e) {
            return new TaskResult.Failure<>(e.error());
        } catch (RuntimeException e) {
            return new TaskResult.Failure<>(new TaskError(TaskError.Code.INTERNAL_ERROR,
                    "Unexpected task failure: " + e.getClass().getSimpleName()));
        }
    }
}
