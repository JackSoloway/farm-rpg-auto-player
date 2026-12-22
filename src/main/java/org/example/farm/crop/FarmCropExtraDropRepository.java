package org.example.farm.crop;

import org.example.items.ItemExtensionRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;

public interface FarmCropExtraDropRepository extends ItemExtensionRepository<FarmCropExtraDrop> {
    @EntityGraph(attributePaths = {"seed.item", "seed.crop.item"})
    List<FarmCropExtraDrop> findAllByItem_ItemId(long itemId);
}
