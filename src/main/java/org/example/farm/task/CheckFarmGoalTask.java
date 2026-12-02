package org.example.farm.task;

import org.example.farm.*;
import org.example.worker.task.*;
import java.util.Objects;

public record CheckFarmGoalTask(long cropItemId, FarmGoal goal,
                               long collectedByWorker) implements Task<FarmGoalCheck> {
    public CheckFarmGoalTask {
        Objects.requireNonNull(goal);

        if (cropItemId <= 0 || collectedByWorker < 0) {
            throw new IllegalArgumentException("Invalid goal check parameters");
        }
    }

    @Override
    public FarmGoalCheck run(TaskContext context) {
        long limit = context.execute(new GetInventoryLimitTask());
        long quantity = context.execute(new GetItemQuantityTask(cropItemId));

        if (quantity >= limit) {
            return new FarmGoalCheck(FarmGoalCheck.CompletionReason.INVENTORY_FULL, limit, quantity);
        }

        boolean reached = switch (goal) {
            case FarmGoal.GrowAmount grow -> collectedByWorker >= grow.amount();
            case FarmGoal.ReachStock stock -> quantity >= stock.amount();
            case FarmGoal.FillInventory ignored -> false;
        };

        return new FarmGoalCheck(reached ? FarmGoalCheck.CompletionReason.TARGET_REACHED : null, limit, quantity);
    }
}
