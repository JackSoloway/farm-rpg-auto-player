package org.example.farm;

/** Explicit game identifiers; Item's database primary key is not a game item ID. */
public record CropDefinition(long cropItemId, long seedItemId, String plantingId,
                             int cropMultiplier, boolean purchasableSeed) {
    public CropDefinition(long cropItemId, long seedItemId, String plantingId) {
        this(cropItemId, seedItemId, plantingId, 1, true);
    }

    public CropDefinition {
        if (cropItemId <= 0 || seedItemId <= 0) {
            throw new IllegalArgumentException("Invalid game item ID");
        }

        if (plantingId != null && plantingId.isBlank()) {
            throw new IllegalArgumentException("Missing planting identifier");
        }

        if (cropMultiplier <= 0) {
            throw new IllegalArgumentException("Crop multiplier must be positive");
        }
    }
}
