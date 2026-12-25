package org.example.farm.crop;

import org.example.items.ItemExtensionRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface FarmCropExtraDropRepository extends ItemExtensionRepository<FarmCropExtraDrop> {
    @EntityGraph(attributePaths = {"seed.item", "seed.crop.item"})
    List<FarmCropExtraDrop> findAllByItem_ItemId(long itemId);

    @Query("""
            select d.seed.item.itemId as seedItemId, d.item.itemId as itemId, d.item.itemName as name
            from FarmCropExtraDrop d
            order by d.seed.item.itemId, d.item.itemId
            """)
    List<CatalogDrop> findCatalogDrops();

    interface CatalogDrop {
        long getSeedItemId();

        long getItemId();

        String getName();
    }
}
