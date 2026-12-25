package org.example.farm.crop;

import org.example.farm.CropDefinition;
import org.example.farm.crop.dto.FarmCropResponse;
import org.example.farm.crop.dto.FarmExtraDropResponse;
import org.example.farm.crop.dto.FarmSeedResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class FarmCropService {
    private static final Comparator<FarmCrop> CROP_ORDER = Comparator
            .comparing(FarmCrop::getItemName, String.CASE_INSENSITIVE_ORDER)
            .thenComparingLong(FarmCrop::getItemId);
    private static final Comparator<FarmCropSeed> SEED_ORDER = Comparator
            .comparingInt(FarmCropSeed::getCropMultiplier)
            .thenComparing(FarmCropSeed::getItemName, String.CASE_INSENSITIVE_ORDER)
            .thenComparingLong(FarmCropSeed::getItemId);
    private final FarmCropRepository crops;
    private final FarmCropSeedRepository seeds;
    private final FarmCropExtraDropRepository extraDrops;

    public FarmCropService(FarmCropRepository crops, FarmCropSeedRepository seeds,
                           FarmCropExtraDropRepository extraDrops) {
        this.crops = crops;
        this.seeds = seeds;
        this.extraDrops = extraDrops;
    }

    public List<FarmCrop> findAll() {
        return crops.findAll();
    }

    public List<FarmCropResponse> readCatalog() {
        var catalog = crops.findAll();

        if (catalog.isEmpty()) {
            return List.of();
        }

        var drops = extraDrops.findCatalogDrops().stream()
                .collect(Collectors.groupingBy(FarmCropExtraDropRepository.CatalogDrop::getSeedItemId,
                        Collectors.mapping(drop -> new FarmExtraDropResponse(drop.getItemId(), drop.getName(),
                                iconUrl(drop.getItemId())), Collectors.toUnmodifiableList())));
        return catalog.stream().sorted(CROP_ORDER).map(crop -> toResponse(crop, drops)).toList();
    }

    private FarmCropResponse toResponse(FarmCrop crop, Map<Long, List<FarmExtraDropResponse>> drops) {
        var variants = crop.getSeeds().stream().sorted(SEED_ORDER)
                .map(seed -> new FarmSeedResponse(seed.getItemId(), seed.getItemName(), iconUrl(seed.getItemId()),
                        seed.getCropMultiplier(), seed.isPurchasableSeed(), drops.getOrDefault(seed.getItemId(), List.of())))
                .toList();
        return new FarmCropResponse(crop.getItemId(), crop.getItemName(), iconUrl(crop.getItemId()), variants);
    }

    private String iconUrl(long itemId) {
        return "/api/items/" + itemId + "/icon";
    }

    public Optional<FarmCrop> findByCropItemId(long cropItemId) {
        return crops.findByItem_ItemId(cropItemId);
    }

    public Optional<CropDefinition> findDefinitionBySeedItemId(long seedItemId) {
        return seeds.findDefinitionBySeedItemId(seedItemId);
    }

    public List<FarmCropSeed> findSeedsByExtraDropItemId(long itemId) {
        return extraDrops.findAllByItem_ItemId(itemId).stream()
                .map(FarmCropExtraDrop::getSeed)
                .toList();
    }
}
