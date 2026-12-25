package org.example.farm.crop;

import org.example.farm.CropDefinition;
import org.example.items.ItemExtensionRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.List;

public interface FarmCropSeedRepository extends ItemExtensionRepository<FarmCropSeed> {
    boolean existsByCsvManagedTrue();

    @Override
    @EntityGraph(attributePaths = {"item", "extraDrops.item"})
    List<FarmCropSeed> findAll();

    @EntityGraph(attributePaths = {"item", "crop.item"})
    Optional<FarmCropSeed> findByItem_ItemId(long itemId);

    @Query("""
            select new org.example.farm.CropDefinition(s.crop.item.itemId, s.item.itemId, s.plantingId,
                                                      s.cropMultiplier, s.purchasableSeed)
            from FarmCropSeed s
            where s.item.itemId = :seedItemId
            """)
    Optional<CropDefinition> findDefinitionBySeedItemId(@Param("seedItemId") long seedItemId);
}
