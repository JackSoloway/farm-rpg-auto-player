package org.example.farm.crop;

import java.util.List;
import java.util.HashSet;

public record CropEntry(long cropItemId, long seedItemId, int cropMultiplier, Boolean purchasableSeed,
                        String plantingId, List<Long> extraDropItemIds, String sacrificingId) {
    public CropEntry {
        if (cropItemId <= 0 || seedItemId <= 0 || cropMultiplier <= 0 || purchasableSeed == null) {
            throw new IllegalArgumentException("Positive item IDs, multiplier and purchase flag required");
        }

        plantingId = optionalId(plantingId);
        sacrificingId = optionalId(sacrificingId);

        if (extraDropItemIds == null) {
            extraDropItemIds = List.of();
        }

        if (extraDropItemIds.stream().anyMatch(id -> id == null || id <= 0)
                || new HashSet<>(extraDropItemIds).size() != extraDropItemIds.size()) {
            throw new IllegalArgumentException("Expected distinct positive extra drop IDs");
        }

        extraDropItemIds = extraDropItemIds.stream().sorted().toList();
    }

    private static String optionalId(String id) {
        if (id == null || id.isBlank()) {
            return null;
        }

        if (id.strip().length() > 255 || id.contains("|")) {
            throw new IllegalArgumentException("Invalid identifier");
        }

        return id.strip();
    }
}
