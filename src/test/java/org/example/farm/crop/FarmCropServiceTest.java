package org.example.farm.crop;

import org.example.farm.CropDefinition;
import org.example.items.Item;
import org.example.items.ItemRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:farm-crop-service-test",
        "spring.jpa.hibernate.ddl-auto=create-drop", "spring.jpa.open-in-view=false"})
class FarmCropServiceTest {
    @Autowired
    private FarmCropService service;
    @Autowired
    private FarmCropRepository crops;
    @Autowired
    private FarmCropSeedRepository seeds;
    @Autowired
    private ItemRepository items;
    @Autowired
    private TransactionTemplate transactions;

    @Test
    void readsAllVariantsOutsideTransactionAndUsesSelectedSeed() {
        transactions.executeWithoutResult(status -> {
            var crop = crops.save(new FarmCrop(items.save(new Item(101, "Carrot"))));
            seeds.save(new FarmCropSeed(items.save(new Item(201, "Seeds")), crop, "Carrot"));
            seeds.save(new FarmCropSeed(items.save(new Item(202, "Super seeds")), crop, "SuperCarrot"));
            crops.save(new FarmCrop(items.save(new Item(102, "Corn"))));
        });

        var all = service.findAll();
        assertEquals(2, all.size());
        assertEquals(2, all.stream().filter(crop -> crop.getItemId() == 101).findFirst().orElseThrow().getSeeds().size());
        var crop = service.findByCropItemId(101).orElseThrow();
        assertEquals(List.of(201L, 202L), crop.getSeeds().stream().map(FarmCropSeed::getItemId).sorted().toList());
        assertEquals(new CropDefinition(101, 201, "Carrot"), service.findDefinitionBySeedItemId(201).orElseThrow());
        assertEquals(new CropDefinition(101, 202, "SuperCarrot"), service.findDefinitionBySeedItemId(202).orElseThrow());
    }

    @Test
    void returnsEmptyForUnknownGameIds() {
        assertTrue(service.findByCropItemId(999).isEmpty());
        assertTrue(service.findDefinitionBySeedItemId(999).isEmpty());
    }
}
