package org.example.farm;

import org.example.farm.task.*;
import org.example.worker.Worker;
import org.example.worker.WorkerResult;
import org.example.worker.task.*;
import java.util.Objects;

/** Repeated full plantings for one crop and goal. Does not start threads or other workers. */
public final class FarmWorker extends Worker {
    private final CropDefinition crop;
    private final FarmGoal goal;
    private final FarmGameClient client;
    private final FarmSettings settings;
    private volatile long collected;
    private volatile Stage stage;

    public FarmWorker(CropDefinition crop, FarmGoal goal, TaskContext context,
                      FarmGameClient client, FarmSettings settings) {
        super(context);
        this.crop = Objects.requireNonNull(crop);
        this.goal = Objects.requireNonNull(goal);
        this.client = Objects.requireNonNull(client);
        this.settings = Objects.requireNonNull(settings);
    }

    public long collected() {
        return collected;
    }

    public Stage stage() {
        return stage;
    }

    @Override
    protected WorkerResult doWork() {
        boolean emptyHarvest = false;

        while (true) {
            var check = perform(Stage.CHECK_GOAL, new CheckFarmGoalTask(client, crop.cropItemId(), goal, collected));

            if (check.completed()) {
                return WorkerResult.completed(check.reason().name());
            }

            if (emptyHarvest) {
                throw TaskFailureException.of(TaskError.Code.GAME_REJECTED,
                        "Harvest credited no items and the goal was not reached");
            }

            long seeds = perform(Stage.CHECK_SEEDS, new GetItemQuantityTask(client, crop.seedItemId()));
            var farm = perform(Stage.CHECK_FARM, new GetFarmStateTask(client));

            if (!farm.available()) {
                perform(Stage.WAIT_FOR_FARM,
                        new WaitForFarmAvailableTask(client, farm, settings.occupiedFarmPollInterval()));
                // Waiting may take hours. Refresh goal and seed stock before making purchases.
                continue;
            }

            long missingSeeds = Math.max(0L, (long) farm.freePlots() - seeds);

            if (missingSeeds > 0) {
                perform(Stage.BUY_SEEDS, new BuySeedsTask(client, crop, missingSeeds));
            }

            perform(Stage.SET_SEEDS, new SetSeedsTask(client, crop));
            var planting = perform(Stage.PLANT, new PlantSeedsTask(client, crop, farm.freePlots()));
            perform(Stage.WAIT_FOR_GROWTH, new WaitTask(planting.growthTime()));
            // Always harvest our planting before checking capacity/goal again. No ripeness polling.
            var harvest = perform(Stage.HARVEST, new HarvestTask(client, crop));
            collected = harvest.collected() > Long.MAX_VALUE - collected
                    ? Long.MAX_VALUE : collected + harvest.collected();
            emptyHarvest = harvest.collected() == 0;
        }
    }

    private <T> T perform(Stage next, Task<T> task) {
        stage = next;
        return task.execute(context).requireValue();
    }

    public enum Stage {
        CHECK_GOAL,
        CHECK_SEEDS,
        CHECK_FARM,
        WAIT_FOR_FARM,
        BUY_SEEDS,
        SET_SEEDS,
        PLANT,
        WAIT_FOR_GROWTH,
        HARVEST
    }
}
