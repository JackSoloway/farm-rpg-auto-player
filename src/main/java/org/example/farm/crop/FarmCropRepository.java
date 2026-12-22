package org.example.farm.crop;

import org.example.items.ItemExtensionRepository;
import org.springframework.data.jpa.repository.EntityGraph;

import java.util.List;
import java.util.Optional;

public interface FarmCropRepository extends ItemExtensionRepository<FarmCrop> {
    @Override
    @EntityGraph(attributePaths = {"item", "seeds.item"})
    List<FarmCrop> findAll();

    @EntityGraph(attributePaths = {"item", "seeds.item"})
    Optional<FarmCrop> findByItem_ItemId(long itemId);
}
