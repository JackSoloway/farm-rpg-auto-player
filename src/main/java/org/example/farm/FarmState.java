package org.example.farm;

import java.util.Arrays;

/** Game plot 11 is seedBeds[0][0]. A null cell means the plot is free. */
public record FarmState(int totalPlots, int freePlots, SeedBed[][] seedBeds, long maxGrowTime) {
    public static final int COLUMNS = 4;

    public FarmState {
        seedBeds = copyRows(seedBeds);
        int free = 0;
        long maximum = Long.MIN_VALUE;

        for (var row : seedBeds) {
            if (row.length != COLUMNS) {
                throw new IllegalArgumentException("Expected four plots per row");
            }

            for (var bed : row) {
                if (bed == null) {
                    free++;
                } else {
                    maximum = Math.max(maximum, bed.growTime());
                }
            }
        }

        if (totalPlots != seedBeds.length * COLUMNS || freePlots != free
                || maxGrowTime != (free == totalPlots ? 0 : maximum)) {
            throw new IllegalArgumentException("Inconsistent farm state");
        }
    }

    private static SeedBed[][] copyRows(SeedBed[][] beds) {
        return Arrays.stream(beds).map(SeedBed[]::clone).toArray(SeedBed[][]::new);
    }

    @Override
    public SeedBed[][] seedBeds() {
        return copyRows(seedBeds);
    }

    public boolean available() {
        return totalPlots > 0 && freePlots == totalPlots;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof FarmState state && Arrays.deepEquals(seedBeds, state.seedBeds);
    }

    @Override
    public int hashCode() {
        return Arrays.deepHashCode(seedBeds);
    }

    /** Signed seconds until maturity. Negative values indicate elapsed time since ripening. */
    public record SeedBed(long seedItemId, long growTime) {
        public SeedBed {
            if (seedItemId <= 0) {
                throw new IllegalArgumentException("Invalid seed ID");
            }
        }
    }
}
