package org.example.farm.crop;

import org.example.farm.CropDefinition;
import org.example.items.ItemExtensionRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface FarmCropSeedRepository extends ItemExtensionRepository<FarmCropSeed> {
    @EntityGraph(attributePaths = {"item", "crop.item"})
    Optional<FarmCropSeed> findByItem_ItemId(long itemId);

    @Query("""
            select new org.example.farm.CropDefinition(s.crop.item.itemId, s.item.itemId, s.plantingId)
            from FarmCropSeed s
            where s.item.itemId = :seedItemId
            """)
    Optional<CropDefinition> findDefinitionBySeedItemId(@Param("seedItemId") long seedItemId);
}
