package org.example.farm;

import java.util.Objects;

/** Explicit game identifiers; Item's database primary key is not a game item ID. */
public record CropDefinition(long cropItemId, long seedItemId, String plantingId) {
    public CropDefinition {
        if (cropItemId <= 0 || seedItemId <= 0) {
            throw new IllegalArgumentException("Invalid game item ID");
        }

        Objects.requireNonNull(plantingId);

        if (plantingId.isBlank()) {
            throw new IllegalArgumentException("Missing planting identifier");
        }
    }
}
