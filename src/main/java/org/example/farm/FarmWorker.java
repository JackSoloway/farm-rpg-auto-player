package org.example.farm;

import jakarta.annotation.Nullable;
import org.example.farm.task.*;
import org.example.farm.task.veggieJuiceBooster.UseVeggieJuiceBoosterTask;
import org.example.farm.task.veggieJuiceBooster.VeggieJuiceBoosterTaskSettings;
import org.example.worker.Worker;
import org.example.worker.WorkerResult;
import org.example.worker.task.*;

import java.time.Duration;
import java.util.concurrent.ThreadLocalRandom;

/** Repeated full plantings for one crop and goal. Does not start threads or other workers. */
public final class FarmWorker extends Worker {
    private final CropDefinition crop;
    private final FarmGoal goal;
    private final FarmSettings settings;
    @Nullable
    private final VeggieJuiceBoosterTaskSettings vjbSettings;
    private volatile long collected;
    private volatile Stage stage;

    public FarmWorker(CropDefinition crop, FarmGoal goal, TaskContext context, FarmSettings settings, @Nullable VeggieJuiceBoosterTaskSettings vjbSettings) {
        super(context);
        this.crop = crop;
        this.goal = goal;
        this.settings = settings;
        this.vjbSettings = vjbSettings;
    }

    public long collected() {
        return collected;
    }

    public Stage stage() {
        return stage;
    }

    @Override
    protected WorkerResult runInternal() {
        boolean emptyHarvest = false;

        while (true) {
            var check = setStageAndExecuteTask(Stage.CHECK_GOAL, new CheckFarmGoalTask(crop.cropItemId(), goal, collected));

            if (check.completed()) {
                return WorkerResult.completed(check.reason());
            }

            if (emptyHarvest) {
                throw TaskFailureException.of(TaskError.Code.GAME_REJECTED,
                        "Harvest credited no items and the goal was not reached");
            }

            long seeds = setStageAndExecuteTask(Stage.CHECK_SEEDS, new GetItemQuantityTask(crop.seedItemId()));
            var farm = setStageAndExecuteTask(Stage.CHECK_FARM, new GetFarmStateTask());

            if (!farm.available()) {
                setStageAndExecuteTask(Stage.WAIT_FOR_FARM,
                        new WaitForFarmAvailableTask(farm, settings.occupiedFarmPollInterval()));
                // Waiting may take hours. Refresh goal and seed stock before making purchases.
                continue;
            }

            long missingSeeds = Math.max(0L, (long) farm.freePlots() - seeds);

            if (missingSeeds > 0) {
                if (!crop.purchasableSeed()) {
                    throw TaskFailureException.of(TaskError.Code.INSUFFICIENT_SEEDS,
                            "Seed item " + crop.seedItemId() + " cannot be purchased: need "
                                    + farm.freePlots() + ", have " + seeds);
                }

                setStageAndExecuteTask(Stage.BUY_SEEDS, new BuySeedsTask(crop, missingSeeds));
            }

            setStageAndExecuteTask(Stage.SET_SEEDS, new SetSeedsTask(crop));
            var planting = setStageAndExecuteTask(Stage.PLANT, new PlantSeedsTask(crop, farm.freePlots()));
            var growthTime = planting.growthTime();
            boolean vjbResult = false;

            if (vjbSettings != null) {
                vjbResult = setStageAndExecuteTask(Stage.USE_VEGGIE_JUICE_BOOSTER, new UseVeggieJuiceBoosterTask(vjbSettings));
            }

            if (vjbResult) {
                farm = setStageAndExecuteTask(Stage.CHECK_FARM, new GetFarmStateTask());

                if (farm.maxGrowTime() < growthTime.getSeconds()) {
                    growthTime = Duration.ofSeconds(farm.maxGrowTime());
                }
            }

            setStageAndExecuteTask(Stage.WAIT_FOR_GROWTH,
                    new WaitTask(
                            growthTime
                                    .plusSeconds(ThreadLocalRandom.current().nextLong(5, 11))));
            // Always harvest our planting before checking capacity/goal again. No ripeness polling.
            var harvest = setStageAndExecuteTask(Stage.HARVEST, new HarvestTask(crop));
            collected = harvest.collected() > Long.MAX_VALUE - collected
                    ? Long.MAX_VALUE : collected + harvest.collected();
            emptyHarvest = harvest.collected() == 0;
        }
    }

    private <T> T setStageAndExecuteTask(Stage next, Task<T> task) {
        stage = next;
        return context.execute(task);
    }

    public enum Stage {
        CHECK_GOAL,
        CHECK_SEEDS,
        CHECK_FARM,
        WAIT_FOR_FARM,
        BUY_SEEDS,
        SET_SEEDS,
        PLANT,
        USE_VEGGIE_JUICE_BOOSTER,
        WAIT_FOR_GROWTH,
        HARVEST
    }
}
