package org.example.farm;

import org.example.farm.FarmState.SeedBed;
import org.example.farm.task.veggieJuiceBooster.VeggieJuiceBoosterTaskSettings;
import org.example.gameHttp.*;
import org.example.farm.task.*;
import org.example.worker.Worker;
import org.example.worker.CompletionReason;
import org.example.worker.task.*;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;

/** Offline worker control-flow tests. Unknown game operations are substituted until their TODOs are filled. */
class FarmWorkerTest {
    private static final CropDefinition CROP = new CropDefinition(10, 20, "crop-selection");
    private static final FarmState EMPTY_FARM = new FarmState(4, 4, new SeedBed[1][4], 0);
    private static final SeedBed BED = new SeedBed(99, 2);
    private static final FarmState FULL_FARM = new FarmState(4, 0, new SeedBed[][]{{BED, BED, BED, BED}}, 2);
    private final FakeTime time = new FakeTime();
    private final FakeGame game = new FakeGame();
    private final TaskContext context = new FakeContext();

    private FarmWorker worker(FarmGoal goal) {
        return new FarmWorker(CROP, goal, context, new FarmSettings(Duration.ofSeconds(7)), null);
    }

    @Test
    void alreadyReachedStockDoesNotTouchSeedsOrPlotsAndCannotRunTwice() {
        game.stock = 12;
        var worker = worker(new FarmGoal.ReachStock(10));
        assertEquals(CompletionReason.TARGET_REACHED, worker.run().reason());
        assertEquals(List.of("limit", "stock"), game.calls);
        assertEquals(Worker.State.COMPLETED, worker.state());
        assertEquals(worker.state(), worker.result().state());
        assertThrows(IllegalStateException.class, worker::run);
    }

    @Test
    void everyGoalCompletesAtCapacityEvenWhenRequestedAmountIsLarger() {
        for (FarmGoal goal : List.of(new FarmGoal.GrowAmount(500), new FarmGoal.ReachStock(500), new FarmGoal.FillInventory())) {
            game.calls.clear();
            game.stock = game.limit;
            assertEquals(CompletionReason.INVENTORY_FULL, worker(goal).run().reason());
            assertEquals(List.of("limit", "stock"), game.calls);
        }
    }

    @Test
    void growAmountIgnoresInitialStockAndRunsSeveralFullCycles() {
        game.stock = 50;
        game.seeds = 1;
        var worker = worker(new FarmGoal.GrowAmount(3));
        assertEquals(CompletionReason.TARGET_REACHED, worker.run().reason());
        assertEquals(4, worker.collected());
        assertEquals(54, game.stock);
        assertEquals(List.of(
                "limit", "stock", "seeds", "farm", "buy:3", "set", "plant:4", "harvest",
                "limit", "stock", "seeds", "farm", "buy:4", "set", "plant:4", "harvest",
                "limit", "stock"), game.calls);
        assertEquals(Duration.ofSeconds(6).toNanos(), time.now - game.harvestDelay);
        assertEquals(2, game.harvests);
    }

    @Test
    void unavailablePurchaseStopsBeforeSelectionWhenSeedsAreMissing() {
        var crop = new CropDefinition(10, 20, null, 1, false);

        for (long stock : List.of(0L, 3L)) {
            game.calls.clear();
            game.seeds = stock;
            var worker = new FarmWorker(crop, new FarmGoal.GrowAmount(1), context,
                    new FarmSettings(Duration.ofSeconds(7)), null);
            assertEquals(TaskError.Code.INSUFFICIENT_SEEDS, worker.run().error().code());
            assertEquals(List.of("limit", "stock", "seeds", "farm"), game.calls);
        }
    }

    @Test
    void plantsNonPurchasableSeedsAndCountsOnlyActualHarvestBeforeRunningOut() {
        game.seeds = 4;
        var crop = new CropDefinition(10, 20, null, 10, false);
        var worker = new FarmWorker(crop, new FarmGoal.GrowAmount(3), context,
                new FarmSettings(Duration.ofSeconds(7)), null);
        assertEquals(TaskError.Code.INSUFFICIENT_SEEDS, worker.run().error().code());
        assertEquals(2, worker.collected());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "set", "plant:4", "harvest",
                "limit", "stock", "seeds", "farm"), game.calls);
    }

    @Test
    void enoughSeedsSkipsPurchaseButStillSetsSeedsBeforePlanting() {
        game.seeds = 20;
        assertEquals(Worker.State.COMPLETED, worker(new FarmGoal.ReachStock(2)).run().state());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "set", "plant:4", "harvest", "limit", "stock"), game.calls);
    }

    @Test
    void reachingCapacityDuringGrowthStillHarvestsBeforeCheckingGoal() {
        game.onPlant = () -> game.stock = game.limit;
        var worker = worker(new FarmGoal.GrowAmount(500));
        assertEquals(CompletionReason.INVENTORY_FULL, worker.run().reason());
        assertEquals(1, game.harvests);
        assertEquals(0, worker.collected());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "buy:4", "set", "plant:4", "harvest", "limit", "stock"), game.calls);
        assertFalse(game.planted);
    }

    @Test
    void fillsInventoryAcrossCyclesAndCountsOnlyCreditedHarvest() {
        game.limit = 3;
        var worker = worker(new FarmGoal.FillInventory());
        assertEquals(CompletionReason.INVENTORY_FULL, worker.run().reason());
        assertEquals(3, worker.collected());
        assertEquals(2, game.harvests);
    }

    @Test
    void waitsForForeignCropToBeRemovedAndRefreshesSeedStockAfterWaiting() {
        game.farmStates.add(new FarmState(4, 3, new SeedBed[][]{{BED, null, null, null}}, 2));
        game.farmStates.add(FULL_FARM);
        game.farmStates.add(EMPTY_FARM);

        game.onFarm = () -> {
            if (game.farmStates.isEmpty()) {
                game.seeds = 10;
            }
        };

        var worker = worker(new FarmGoal.GrowAmount(1));
        assertEquals(Worker.State.COMPLETED, worker.run().state());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "farm", "farm",
                "limit", "stock", "seeds", "farm", "set", "plant:4", "harvest", "limit", "stock"), game.calls);
        assertEquals(Duration.ofSeconds(17).toNanos(), time.now - game.harvestDelay);
        assertEquals(1, game.harvests); // Never harvested the foreign crop.
    }

    @Test
    void noPlotsFailsWithoutBuyingOrBusyLooping() {
        game.farmStates.add(new FarmState(0, 0, new SeedBed[0][4], 0));
        assertEquals(TaskError.Code.GAME_REJECTED, worker(new FarmGoal.FillInventory()).run().error().code());
        assertEquals(List.of("limit", "stock", "seeds", "farm"), game.calls);
    }

    @Test
    void cancelledBeforeStartDoesNotSendRequests() {
        var worker = worker(new FarmGoal.FillInventory());
        worker.cancel();
        assertEquals(Worker.State.CANCELLED, worker.run().state());
        assertEquals(CompletionReason.CANCELLED, worker.result().reason());
        assertTrue(game.calls.isEmpty());
    }

    @Test
    void cancellationDuringForeignCropWaitStopsPolling() {
        game.farmStates.add(FULL_FARM);
        var worker = worker(new FarmGoal.FillInventory());
        time.onSleep = worker::cancel;
        assertEquals(Worker.State.CANCELLED, worker.run().state());
        assertEquals(List.of("limit", "stock", "seeds", "farm"), game.calls);
    }

    @Test
    void cancellationDuringGrowthDoesNotPretendToRollbackPlanting() {
        var worker = worker(new FarmGoal.FillInventory());
        time.onSleep = worker::cancel;
        assertEquals(Worker.State.CANCELLED, worker.run().state());
        assertTrue(game.planted);
        assertEquals(0, game.harvests);
    }

    @Test
    void purchaseTimeoutIsUnknownAndIsNeverRetried() {
        game.purchaseTimeout = true;
        var result = worker(new FarmGoal.GrowAmount(1)).run();
        assertEquals(Worker.State.FAILED, result.state());
        assertEquals(CompletionReason.ERROR, result.reason());
        assertEquals(TaskError.Code.ACTION_RESULT_UNKNOWN, result.error().code());
        assertEquals(List.of("limit", "stock", "seeds", "farm", "buy:4"), game.calls);
    }

    @Test
    void rejectedSeedSelectionPreventsPlanting() {
        game.rejectSelection = true;
        assertEquals(TaskError.Code.GAME_REJECTED, worker(new FarmGoal.GrowAmount(1)).run().error().code());
        assertEquals("set", game.calls.getLast());
        assertFalse(game.planted);
    }

    @Test
    void malformedInventoryStopsBeforeAnyMutation() {
        game.stock = -1;
        assertEquals(TaskError.Code.INVALID_RESPONSE, worker(new FarmGoal.FillInventory()).run().error().code());
        assertEquals(List.of("limit", "stock"), game.calls);
    }

    @Test
    void zeroHarvestWithoutCompletionDoesNotBuyForever() {
        game.creditNothing = true;
        assertEquals(TaskError.Code.GAME_REJECTED, worker(new FarmGoal.FillInventory()).run().error().code());
        assertEquals(1, game.harvests);
        assertFalse(game.planted);
    }

    @Test
    void realGameSeedsBuying() {

    }

    @Test
    @Disabled("Использует реальный игровой аккаунт")
    void realGameSeedsFarming() {
        var cropItemId = 19L;
        var seedItemId = 20L;
        var plantingId = "Carrot";
        var cropDefinition = new CropDefinition(cropItemId, seedItemId, plantingId);

        var settings = new Properties();
        var settingsPath = Path.of("buy-seeds-check.local.properties");

        try (var reader = Files.newBufferedReader(settingsPath)) {
            settings.load(reader);
        }
        catch (IOException e) {
            System.out.println("Failed to load settings file");
            return;
        }

        var timeout = Duration.ofSeconds(20);
        var client = new RealGameHttpClient(timeout);
        var env = System.getenv();
        String rawCookie = env.getOrDefault("GAME_COOKIE", settings.getProperty("GAME_COOKIE"));
        long farmId = Long.parseLong(settings.getProperty("FARM_ID"));
        var taskContext = new TaskContext(client, new GameCookie(rawCookie), farmId, Duration.ZERO, timeout);
        var farmGoal = new FarmGoal.FillInventory();
        var farmSettings = new FarmSettings(Duration.ofSeconds(20));
        String juiceId = settings.getProperty("VEGGIE_JUICE_ITEM_ID");
        org.junit.jupiter.api.Assumptions.assumeTrue(juiceId != null, "Missing VEGGIE_JUICE_ITEM_ID");
        var vjbSettings = new VeggieJuiceBoosterTaskSettings(1, Long.parseLong(juiceId));
        var worker = new FarmWorker(cropDefinition, farmGoal, taskContext, farmSettings, vjbSettings);
        var result = worker.run();
        assertEquals(Worker.State.COMPLETED, result.state(), () -> "FarmWorker failed: " + result.error());
    }

    /** Only unfinished HTTP operations are substituted; composite tasks and worker run unchanged. */
    private class FakeContext extends TaskContext {
        FakeContext() {
            super(request -> new GameHttpResult(200,
                    "you cannot have more than <strong>" + game.inventoryLimit(null) + "</strong> of any"),
                    new GameCookie("test=offline"), Duration.ZERO, Duration.ofSeconds(2), time);
        }

        @Override
        @SuppressWarnings("unchecked")
        public <T> T execute(Task<T> task) {
            checkCancelled();
            Object result;

            if (task instanceof GetItemQuantityTask quantity) {
                result = request(false, () -> game.itemQuantity(cookie(), quantity.itemId()));

                if ((Long) result < 0) {
                    throw TaskFailureException.of(TaskError.Code.INVALID_RESPONSE, "Negative stock");
                }
            } else if (task instanceof GetFarmStateTask) {
                result = request(false, () -> game.farmState(cookie()));
            } else if (task instanceof BuySeedsTask buy) {
                result = request(true, () -> game.buySeeds(cookie(), buy.crop(), buy.quantity()));
            } else if (task instanceof SetSeedsTask set) {
                result = request(true, () -> game.setSeeds(cookie(), set.crop()));
            } else if (task instanceof PlantSeedsTask plant) {
                result = request(true, () -> game.plant(cookie(), plant.crop(), plant.plots()));
            } else if (task instanceof HarvestTask harvest) {
                result = request(true, () -> game.harvest(cookie(), harvest.crop()));
            } else {
                return super.execute(task);
            }

            return (T) result;
        }
    }

    private class FakeGame {
        final List<String> calls = new ArrayList<>();
        final Deque<FarmState> farmStates = new ArrayDeque<>();
        long limit = 100, stock, seeds;
        int harvests;
        long harvestAt;
        long harvestDelay;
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
            var result = farmStates.isEmpty() ? EMPTY_FARM : farmStates.removeFirst();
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

        public Boolean setSeeds(GameCookie cookie, CropDefinition crop) {
            calls.add("set");

            if (rejectSelection) {
                throw TaskFailureException.of(TaskError.Code.GAME_REJECTED, "Selection rejected");
            }

            return true;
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
            long delay = time.now - harvestAt;
            assertTrue(delay >= Duration.ofSeconds(5).toNanos() && delay <= Duration.ofSeconds(10).toNanos());
            harvestDelay += delay;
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
