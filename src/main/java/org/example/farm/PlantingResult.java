package org.example.farm;

import java.time.Duration;

/** Seconds must guarantee readiness, including any game-side timing margin. */
public record PlantingResult(int plantedPlots, long readyAfterSeconds) {
    public PlantingResult {
        if (plantedPlots <= 0 || readyAfterSeconds < 0) {
            throw new IllegalArgumentException("Invalid planting result");
        }

        Duration.ofSeconds(readyAfterSeconds).toNanos();
    }

    public Duration growthTime() {
        return Duration.ofSeconds(readyAfterSeconds);
    }
}
