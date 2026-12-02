package org.example.farm;

import org.example.worker.CompletionReason;

public record FarmGoalCheck(CompletionReason reason, long inventoryLimit, long cropQuantity) {
    public boolean completed() {
        return reason != null;
    }
}
