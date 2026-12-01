package org.example.worker.task;

import java.time.Duration;

/** Monotonic time and synchronous sleep, replaceable in offline tests. */
public interface WaitSupport {
    long nanoTime();

    void sleep(Duration duration) throws InterruptedException;

    static WaitSupport system() {
        return new WaitSupport() {
            public long nanoTime() {
                return System.nanoTime();
            }

            public void sleep(Duration duration) throws InterruptedException {
                Thread.sleep(duration);
            }
        };
    }
}
