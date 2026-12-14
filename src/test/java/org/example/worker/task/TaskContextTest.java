package org.example.worker.task;

import org.example.gameHttp.*;
import org.example.gameAuth.GameSession;
import org.example.farm.CropDefinition;
import org.example.farm.task.GetFarmStateTask;
import org.example.farm.task.PlantSeedsTask;
import org.example.farm.task.HarvestTask;
import org.junit.jupiter.api.Test;
import java.io.IOException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class TaskContextTest {
    @Test
    void snapshotsCookieAndFarmIdFromSameSession() {
        var cookie = new GameCookie("test=offline");
        var session = new GameSession("player", cookie, 123, 456);
        var context = new TaskContext(new StubGameHttpClient(new GameHttpResult(200, "")),
                session, Duration.ZERO, Duration.ofSeconds(2));
        session.setCookie(new GameCookie("test=changed"));
        session.setGameIds(789, 987);

        assertEquals(cookie, context.cookie());
        assertEquals(456, context.farmId());
    }

    @Test
    void farmTasksRejectMissingFarmIdBeforeSending() {
        var client = new StubGameHttpClient(new GameHttpResult(200, "must not be used"));
        var cookie = new GameCookie("test=offline");
        var crop = new CropDefinition(11, 12, "unused");
        var contexts = List.of(
                new TaskContext(client, cookie, Duration.ZERO, Duration.ofSeconds(2)),
                new TaskContext(client, new GameSession("legacy", cookie), Duration.ZERO, Duration.ofSeconds(2)));

        for (var context : contexts) {
            for (Task<?> task : List.of(new GetFarmStateTask(), new PlantSeedsTask(crop, 2), new HarvestTask(crop))) {
                var failure = assertInstanceOf(TaskResult.Failure.class, task.execute(context));
                assertEquals(TaskError.Code.NOT_CONFIGURED, failure.error().code());
            }
        }

        assertTrue(client.requests().isEmpty());
    }

    @Test
    void compositeTasksShareRequestDelayAndRunOnCallingThread() {
        var time = new FakeTime();

        var context = new TaskContext(new StubGameHttpClient(new GameHttpResult(200, "offline")),
                new GameCookie("test=offline"), Duration.ofSeconds(2), Duration.ofSeconds(2), time);

        var starts = new ArrayList<Long>();
        Thread caller = Thread.currentThread();

        Task<Long> read = ctx -> ctx.request(false, () -> {
            assertSame(caller, Thread.currentThread());
            starts.add(time.now);
            time.now += Duration.ofSeconds(1).toNanos();
            return 10L;
        });

        Task<Long> composite = ctx -> read.execute(ctx).requireValue() + read.execute(ctx).requireValue();
        assertEquals(20L, composite.execute(context).requireValue());
        assertEquals(List.of(0L, Duration.ofSeconds(3).toNanos()), starts);
    }

    @Test
    void longWaitAlreadySatisfiesRequestDelay() {
        var time = new FakeTime();

        var context = new TaskContext(new StubGameHttpClient(new GameHttpResult(200, "offline")),
                new GameCookie("test=offline"), Duration.ofSeconds(2), Duration.ofSeconds(2), time);

        context.request(false, () -> true);
        new WaitTask(Duration.ofSeconds(5)).execute(context).requireValue();
        context.request(false, () -> true);
        assertEquals(Duration.ofSeconds(5).toNanos(), time.now);
    }

    @Test
    void requestFailuresAreTypedWithoutAutomaticRetries() {
        var context = new TaskContext(new StubGameHttpClient(new GameHttpResult(200, "offline")),
                new GameCookie("test=offline"), Duration.ZERO, Duration.ofSeconds(2));

        for (boolean mutation : new boolean[]{false, true}) {
            Task<Boolean> task = ctx -> ctx.request(mutation, () -> { throw new IOException("offline"); });

            var result = assertInstanceOf(TaskResult.Failure.class, task.execute(context));
            assertEquals(mutation ? TaskError.Code.ACTION_RESULT_UNKNOWN : TaskError.Code.TRANSPORT_ERROR,
                    result.error().code());
        }
    }

    @Test
    void interruptedMutationPreservesUnknownOutcomeAndInterruptFlag() {
        var context = new TaskContext(new StubGameHttpClient(new GameHttpResult(200, "offline")),
                new GameCookie("test=offline"), Duration.ZERO, Duration.ofSeconds(2));

        try {
            Task<Boolean> task = ctx -> ctx.request(true, () -> { throw new InterruptedException(); });

            var result = assertInstanceOf(TaskResult.Failure.class, task.execute(context));
            assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, result.error().code());
            assertTrue(Thread.currentThread().isInterrupted());
        } finally {
            Thread.interrupted();
        }
    }

    @Test
    void interruptedWaitCancelsAndRestoresInterruptFlag() {
        var time = new WaitSupport() {
            public long nanoTime() {
                return 0;
            }

            public void sleep(Duration duration) throws InterruptedException {
                throw new InterruptedException();
            }
        };

        var context = new TaskContext(new StubGameHttpClient(new GameHttpResult(200, "offline")),
                new GameCookie("test=offline"), Duration.ZERO, Duration.ofSeconds(2), time);

        try {
            var failure = assertInstanceOf(TaskResult.Failure.class, new WaitTask(Duration.ofSeconds(1)).execute(context));
            assertEquals(TaskError.Code.CANCELLED, failure.error().code());
            assertTrue(Thread.currentThread().isInterrupted());
        } finally {
            Thread.interrupted();
        }
    }

    private static class FakeTime implements WaitSupport {
        long now;

        public long nanoTime() {
            return now;
        }

        public void sleep(Duration duration) {
            now += duration.toNanos();
        }
    }
}
