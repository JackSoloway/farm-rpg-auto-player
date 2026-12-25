package org.example.farm.crop.dto;

import java.util.List;

public record FarmSeedResponse(long seedItemId, String name, String imageUrl, int cropMultiplier,
                               boolean purchasableSeed, List<FarmExtraDropResponse> extraDrops) {
}
