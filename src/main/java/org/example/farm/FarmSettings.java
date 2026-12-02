package org.example.farm;

import java.time.Duration;

public record FarmSettings(Duration occupiedFarmPollInterval) {
    public FarmSettings {
        if (occupiedFarmPollInterval.isZero() || occupiedFarmPollInterval.isNegative()) {
            throw new IllegalArgumentException("Farm polling interval must be positive");
        }

        occupiedFarmPollInterval.toNanos();
    }
}
