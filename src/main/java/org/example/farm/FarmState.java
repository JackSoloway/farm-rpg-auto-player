package org.example.farm;

import java.util.Map;

/** Occupied plots are grouped by the game item ID of their crop. Ripeness is not polled. */
public record FarmState(int totalPlots, int freePlots, Map<Long, Integer> occupiedByCrop) {
    public FarmState {
        occupiedByCrop = Map.copyOf(occupiedByCrop);

        if (totalPlots < 0
                || freePlots < 0
                || freePlots > totalPlots
                || occupiedByCrop.entrySet().stream().anyMatch(e -> e.getKey() <= 0 || e.getValue() <= 0)
                || occupiedByCrop.values().stream().mapToLong(Integer::longValue).sum() != totalPlots - freePlots) {
            throw new IllegalArgumentException("Inconsistent farm state");
        }
    }

    public boolean available() {
        return totalPlots > 0 && freePlots == totalPlots;
    }
}
