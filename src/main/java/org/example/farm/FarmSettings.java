package org.example.farm;

import java.time.Duration;
import java.util.Objects;

public record FarmSettings(Duration occupiedFarmPollInterval) {
    public FarmSettings {
        Objects.requireNonNull(occupiedFarmPollInterval);

        if (occupiedFarmPollInterval.isZero() || occupiedFarmPollInterval.isNegative()) {
            throw new IllegalArgumentException("Farm polling interval must be positive");
        }

        occupiedFarmPollInterval.toNanos();
    }
}
