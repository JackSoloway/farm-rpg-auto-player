package org.example.farm.crop;

import org.example.items.ItemExtensionRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.Optional;

public interface FarmCropSeedRepository extends ItemExtensionRepository<FarmCropSeed> {
    @EntityGraph(attributePaths = {"item", "crop.item"})
    Optional<FarmCropSeed> findByItem_ItemId(long itemId);
}
