package org.example.worker;

import org.example.worker.task.TaskContext;
import org.example.worker.task.TaskError;
import org.example.worker.task.TaskFailureException;
import java.util.Objects;
import java.util.concurrent.atomic.AtomicReference;

/** One goal, one execution on the caller's thread. Owns neither a queue nor a thread. */
public abstract class Worker {
    protected final TaskContext context;
    private final AtomicReference<State> state = new AtomicReference<>(State.NEW);
    private volatile WorkerResult result;

    protected Worker(TaskContext context) {
        this.context = Objects.requireNonNull(context);
    }

    public final WorkerResult execute() {
        if (!state.compareAndSet(State.NEW, State.RUNNING)) {
            throw new IllegalStateException("Worker can only execute once");
        }

        WorkerResult outcome;

        try {
            context.checkCancelled();
            outcome = Objects.requireNonNull(doWork());
        } catch (TaskFailureException e) {
            outcome = WorkerResult.failed(e.error());
        } catch (RuntimeException e) {
            outcome = WorkerResult.failed(new TaskError(TaskError.Code.INTERNAL_ERROR,
                    "Unexpected worker failure: " + e.getClass().getSimpleName()));
        }

        result = outcome;
        state.set(outcome.state());
        return outcome;
    }

    public final void cancel() {
        context.cancel();
    }

    public final State state() {
        return state.get();
    }

    public final WorkerResult result() {
        return result;
    }

    protected abstract WorkerResult doWork();

    public enum State {
        NEW,
        RUNNING,
        COMPLETED,
        FAILED,
        CANCELLED
    }
}
