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

    public FarmCropService(FarmCropRepository crops, FarmCropSeedRepository seeds) {
        this.crops = crops;
        this.seeds = seeds;
    }

    public List<FarmCrop> findAll() {
        return crops.findAll();
    }

    public Optional<FarmCrop> findByCropItemId(long cropItemId) {
        return crops.findByItem_ItemId(cropItemId);
    }

    public Optional<CropDefinition> findDefinitionBySeedItemId(long seedItemId) {
        return seeds.findByItem_ItemId(seedItemId)
                .map(seed -> new CropDefinition(seed.getCrop().getItemId(), seed.getItemId(), seed.getPlantingId()));
    }
}
