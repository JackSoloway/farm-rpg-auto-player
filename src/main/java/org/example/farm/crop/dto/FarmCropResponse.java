package org.example.farm.crop.dto;

import java.util.List;

public record FarmCropResponse(long cropItemId, String name, String imageUrl, List<FarmSeedResponse> seeds) {
}
