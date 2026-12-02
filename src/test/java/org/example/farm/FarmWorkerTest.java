package org.example.farm;

import org.example.gameHttp.GameCookie;
import org.example.worker.Worker;
import org.example.worker.task.*;
import org.junit.jupiter.api.Test;
import java.io.IOException;
import java.time.Duration;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

/** Entirely offline: no HttpFarmGameClient and no real sleeps. */
class FarmWorkerTest {
    private static final CropDefinition CROP = new CropDefinition(10, 20, "crop-selection");
    private final FakeTime time = new FakeTime();
    private final FakeGame game = new FakeGame();
    private final TaskContext context = new TaskContext(new GameCookie("test=offline"), Duration.ZERO, time);

    private FarmWorker worker(FarmGoal goal) {
        return new FarmWorker(CROP, goal, context, game, new FarmSettings(Duration.ofSeconds(7)));
    }

    @Test
    void alreadyReachedStockDoesNotTouchSeedsOrPlotsAndCannotRunTwice() {
        game.stock = 12;
        var worker = worker(new FarmGoal.ReachStock(10));
        assertEquals("TARGET_REACHED", worker.execute().reason());
        assertEquals(List.of("limit", "stock"), game.calls);
        assertEquals(Worker.State.COMPLETED, worker.state());
        assertEquals(worker.state(), worker.result().state());
        assertThrows(IllegalStateException.class, worker::execute);
    }

    @Test
    void everyGoalCompletesAtCapacityEvenWhenRequestedAmountIsLarger() {
        for (FarmGoal goal : List.of(new FarmGoal.GrowAmount(500), new FarmGoal.ReachStock(500), new FarmGoal.FillInventory())) {
            game.calls.clear();
            game.stock = game.limit;
            assertEquals("INVENTORY_FULL", worker(goal).execute().reason());
            assertEquals(List.of("limit", "stock"), game.calls);
        }
    }

    @Test
    void growAmountIgnoresInitialStockAndRunsSeveralFullCycles() {
        game.stock = 50;
        game.seeds = 1;
        var worker = worker(new FarmGoal.GrowAmount(3));
        assertEquals("TARGET_REACHED", worker.execute().reason());
        assertEquals(4, worker.collected());
        assertEquals(54, game.stock);
        assertEquals(List.of(
                "limit", "stock", "seeds", "farm", "buy:1", "set", "plant:2", "harvest",
                "limit", "stock", "seeds", "farm", "buy:2", "set", "plant:2", "harvest",
                "limit", "stock"), game.calls);
        assertEquals(Duration.ofSeconds(6).toNanos(), time.now);
        assertEquals(2, game.harvests);
    }

    @Test
    void enoughSeedsSkipsPurchaseButStillSetsSeedsBeforePlanting() {
        game.seeds = 20;
        assertEquals(Worker.State.COMPLETED, worker(new FarmGoal.ReachStock(2)).execute().state());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "set", "plant:2", "harvest", "limit", "stock"), game.calls);
    }

    @Test
    void reachingCapacityDuringGrowthStillHarvestsBeforeCheckingGoal() {
        game.onPlant = () -> game.stock = game.limit;
        var worker = worker(new FarmGoal.GrowAmount(500));
        assertEquals("INVENTORY_FULL", worker.execute().reason());
        assertEquals(1, game.harvests);
        assertEquals(0, worker.collected());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "buy:2", "set", "plant:2", "harvest", "limit", "stock"), game.calls);
        assertFalse(game.planted);
    }

    @Test
    void fillsInventoryAcrossCyclesAndCountsOnlyCreditedHarvest() {
        game.limit = 3;
        var worker = worker(new FarmGoal.FillInventory());
        assertEquals("INVENTORY_FULL", worker.execute().reason());
        assertEquals(3, worker.collected());
        assertEquals(2, game.harvests);
    }

    @Test
    void waitsForForeignCropToBeRemovedAndRefreshesSeedStockAfterWaiting() {
        game.farmStates.add(new FarmState(2, 1, Map.of(99L, 1)));
        game.farmStates.add(new FarmState(2, 0, Map.of(99L, 2)));
        game.farmStates.add(new FarmState(2, 2, Map.of()));

        game.onFarm = () -> {
            if (game.farmStates.isEmpty()) {
                game.seeds = 10;
            }
        };

        var worker = worker(new FarmGoal.GrowAmount(1));
        assertEquals(Worker.State.COMPLETED, worker.execute().state());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "farm", "farm",
                "limit", "stock", "seeds", "farm", "set", "plant:2", "harvest", "limit", "stock"), game.calls);
        assertEquals(Duration.ofSeconds(17).toNanos(), time.now);
        assertEquals(1, game.harvests); // Never harvested the foreign crop.
    }

    @Test
    void noPlotsFailsWithoutBuyingOrBusyLooping() {
        game.farmStates.add(new FarmState(0, 0, Map.of()));
        assertEquals(TaskError.Code.GAME_REJECTED, worker(new FarmGoal.FillInventory()).execute().error().code());
        assertEquals(List.of("limit", "stock", "seeds", "farm"), game.calls);
    }

    @Test
    void cancelledBeforeStartDoesNotSendRequests() {
        var worker = worker(new FarmGoal.FillInventory());
        worker.cancel();
        assertEquals(Worker.State.CANCELLED, worker.execute().state());
        assertTrue(game.calls.isEmpty());
    }

    @Test
    void cancellationDuringForeignCropWaitStopsPolling() {
        game.farmStates.add(new FarmState(2, 0, Map.of(99L, 2)));
        var worker = worker(new FarmGoal.FillInventory());
        time.onSleep = worker::cancel;
        assertEquals(Worker.State.CANCELLED, worker.execute().state());
        assertEquals(List.of("limit", "stock", "seeds", "farm"), game.calls);
    }

    @Test
    void cancellationDuringGrowthDoesNotPretendToRollbackPlanting() {
        var worker = worker(new FarmGoal.FillInventory());
        time.onSleep = worker::cancel;
        assertEquals(Worker.State.CANCELLED, worker.execute().state());
        assertTrue(game.planted);
        assertEquals(0, game.harvests);
    }

    @Test
    void purchaseTimeoutIsUnknownAndIsNeverRetried() {
        game.purchaseTimeout = true;
        var result = worker(new FarmGoal.GrowAmount(1)).execute();
        assertEquals(Worker.State.FAILED, result.state());
        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, result.error().code());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "buy:2"), game.calls);
    }

    @Test
    void rejectedSeedSelectionPreventsPlanting() {
        game.rejectSelection = true;
        assertEquals(TaskError.Code.GAME_REJECTED, worker(new FarmGoal.GrowAmount(1)).execute().error().code());
        assertEquals("set", game.calls.getLast());
        assertFalse(game.planted);
    }

    @Test
    void malformedInventoryStopsBeforeAnyMutation() {
        game.stock = -1;
        assertEquals(TaskError.Code.INVALID_RESPONSE, worker(new FarmGoal.FillInventory()).execute().error().code());
        assertEquals(List.of("limit", "stock"), game.calls);
    }

    @Test
    void zeroHarvestWithoutCompletionDoesNotBuyForever() {
        game.creditNothing = true;
        assertEquals(TaskError.Code.GAME_REJECTED, worker(new FarmGoal.FillInventory()).execute().error().code());
        assertEquals(1, game.harvests);
        assertFalse(game.planted);
    }

    private class FakeGame implements FarmGameClient {
        final List<String> calls = new ArrayList<>();
        final Deque<FarmState> farmStates = new ArrayDeque<>();
        long limit = 100, stock, seeds;
        int harvests;
        long harvestAt;
        boolean planted, purchaseTimeout, rejectSelection, creditNothing;
        Runnable onPlant = () -> {};
        Runnable onFarm = () -> {};

        public long inventoryLimit(GameCookie cookie) {
            calls.add("limit");
            return limit;
        }

        public long itemQuantity(GameCookie cookie, long itemId) {
            assertTrue(itemId == CROP.cropItemId() || itemId == CROP.seedItemId());
            calls.add(itemId == CROP.cropItemId() ? "stock" : "seeds");
            return itemId == CROP.cropItemId() ? stock : seeds;
        }

        public FarmState farmState(GameCookie cookie) {
            calls.add("farm");
            assertFalse(planted, "Own growth must not be polled");
            var result = farmStates.isEmpty() ? new FarmState(2, 2, Map.of()) : farmStates.removeFirst();
            onFarm.run();
            return result;
        }

        public long buySeeds(GameCookie cookie, CropDefinition crop, long quantity) throws IOException {
            calls.add("buy:" + quantity);

            if (purchaseTimeout) {
                throw new IOException("Simulated lost response");
            }

            seeds += quantity;
            return quantity;
        }

        public Confirmation setSeeds(GameCookie cookie, CropDefinition crop) {
            calls.add("set");

            if (rejectSelection) {
                throw TaskFailureException.of(TaskError.Code.GAME_REJECTED, "Selection rejected");
            }

            return Confirmation.CONFIRMED;
        }

        public PlantingResult plant(GameCookie cookie, CropDefinition crop, int plots) {
            assertEquals("set", calls.getLast());
            calls.add("plant:" + plots);
            assertTrue(seeds >= plots);
            seeds -= plots;
            planted = true;
            harvestAt = time.now + Duration.ofSeconds(3).toNanos();
            onPlant.run();
            return new PlantingResult(plots, 3);
        }

        public HarvestResult harvest(GameCookie cookie, CropDefinition crop) {
            calls.add("harvest");
            assertTrue(planted);
            assertTrue(time.now >= harvestAt, "Harvest must wait the guaranteed duration");
            long credited = creditNothing ? 0 : Math.min(2, limit - stock);
            stock += credited;
            planted = false;
            harvests++;
            return new HarvestResult(credited);
        }
    }

    private static class FakeTime implements WaitSupport {
        long now;
        Runnable onSleep = () -> {};

        public long nanoTime() {
            return now;
        }

        public void sleep(Duration duration) {
            now += duration.toNanos();
            onSleep.run();
        }
    }
}
