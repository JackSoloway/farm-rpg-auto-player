package org.example.farm.crop;

import org.example.farm.CropDefinition;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@Transactional(readOnly = true)
public class FarmCropService {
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
