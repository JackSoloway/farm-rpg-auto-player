package org.example.farm;

public record FarmGoalCheck(CompletionReason reason, long inventoryLimit, long cropQuantity) {
    public boolean completed() {
        return reason != null;
    }

    public enum CompletionReason {
        TARGET_REACHED,
        INVENTORY_FULL
    }
}
