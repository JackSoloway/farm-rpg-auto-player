package org.example.farm;

public sealed interface FarmGoal {
    private static void requirePositive(long amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Goal amount must be positive");
        }
    }

    record GrowAmount(long amount) implements FarmGoal {
        public GrowAmount {
            requirePositive(amount);
        }
    }

    record ReachStock(long amount) implements FarmGoal {
        public ReachStock {
            requirePositive(amount);
        }
    }

    record FillInventory() implements FarmGoal {
    }
}
