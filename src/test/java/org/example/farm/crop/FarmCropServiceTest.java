package org.example.farm.crop;

import jakarta.persistence.EntityManagerFactory;
import org.example.farm.CropDefinition;
import org.example.items.Item;
import org.example.items.ItemRepository;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:farm-crop-service-test",
        "spring.jpa.hibernate.ddl-auto=create-drop", "spring.jpa.open-in-view=false",
        "spring.jpa.properties.hibernate.generate_statistics=true"})
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class FarmCropServiceTest {
    @Autowired
    private FarmCropService service;
    @Autowired
    private FarmCropRepository crops;
    @Autowired
    private FarmCropSeedRepository seeds;
    @Autowired
    private FarmCropExtraDropRepository drops;
    @Autowired
    private ItemRepository items;
    @Autowired
    private TransactionTemplate transactions;
    private Statistics statistics;

    @BeforeAll
    void prepareCatalog(@Autowired EntityManagerFactory factory) {
        statistics = factory.unwrap(SessionFactory.class).getStatistics();
        transactions.executeWithoutResult(status -> {
            var crop = crops.save(new FarmCrop(items.save(new Item(101, "Carrot"))));
            var carrot = seeds.save(new FarmCropSeed(items.save(new Item(201, "Seeds")), crop, "Carrot"));
            seeds.save(new FarmCropSeed(items.save(new Item(202, "Super seeds")), crop, null, 10, false));
            var corn = crops.save(new FarmCrop(items.save(new Item(102, "Corn"))));
            var cornSeed = seeds.save(new FarmCropSeed(items.save(new Item(203, "Corn seeds")), corn, "Corn"));
            crops.save(new FarmCrop(items.save(new Item(103, "Potato"))));
            var shared = items.save(new Item(301, "Shared drop"));
            drops.save(new FarmCropExtraDrop(shared, carrot));
            drops.save(new FarmCropExtraDrop(shared, cornSeed));
            drops.save(new FarmCropExtraDrop(items.save(new Item(302, "Other drop")), carrot));
        });
    }

    @Test
    void groupsCatalogWithSharedDropsInTwoQueries() {
        statistics.clear();
        var catalog = service.readCatalog();
        assertEquals(3, catalog.size());
        var carrot = catalog.getFirst().seeds();
        assertEquals(2, carrot.size());
        assertEquals("Shared drop", carrot.getFirst().extraDrops().getFirst().name());
        assertEquals("Other drop", carrot.getFirst().extraDrops().getLast().name());
        assertTrue(carrot.getLast().extraDrops().isEmpty());
        assertEquals(List.of(carrot.getFirst().extraDrops().getFirst()),
                catalog.get(1).seeds().getFirst().extraDrops());
        assertTrue(catalog.getLast().seeds().isEmpty());
        assertEquals(2, statistics.getPrepareStatementCount());
    }

    @Test
    void readsCatalogWithSeedsInOneQuery() {
        statistics.clear();
        var all = service.findAll();
        assertEquals(List.of(101L, 102L, 103L), all.stream().map(FarmCrop::getItemId).sorted().toList());
        assertEquals(List.of(201L, 202L, 203L), all.stream().flatMap(crop -> crop.getSeeds().stream())
                .map(FarmCropSeed::getItemId).sorted().toList());
        assertTrue(all.stream().filter(crop -> crop.getItemId() == 103).findFirst().orElseThrow().getSeeds().isEmpty());
        assertEquals(1, statistics.getPrepareStatementCount());
    }

    @Test
    void readsAllVariantsOutsideTransactionInOneQuery() {
        statistics.clear();
        var crop = service.findByCropItemId(101).orElseThrow();
        assertEquals("Carrot", crop.getItemName());
        assertEquals(List.of(201L, 202L), crop.getSeeds().stream().map(FarmCropSeed::getItemId).sorted().toList());
        assertEquals(1, statistics.getPrepareStatementCount());
    }

    @Test
    void readsSeedWithItsCropInOneQuery() {
        statistics.clear();
        var seed = seeds.findByItem_ItemId(202).orElseThrow();
        assertEquals("Super seeds", seed.getItemName());
        assertEquals(10, seed.getCropMultiplier());
        assertFalse(seed.isPurchasableSeed());
        assertEquals("Carrot", seed.getCrop().getItemName());
        assertEquals(1, statistics.getPrepareStatementCount());
    }

    @Test
    void projectsSelectedPlantingWithoutLoadingEntities() {
        statistics.clear();
        assertEquals(new CropDefinition(101, 201, "Carrot"), service.findDefinitionBySeedItemId(201).orElseThrow());
        assertEquals(new CropDefinition(101, 202, null, 10, false), service.findDefinitionBySeedItemId(202).orElseThrow());
        assertEquals(2, statistics.getPrepareStatementCount());
        assertEquals(0, statistics.getEntityLoadCount());
    }

    @Test
    void findsOnlySeedsForRequestedDropWithTheirCropsInOneQuery() {
        statistics.clear();
        var matches = service.findSeedsByExtraDropItemId(301);
        var definitions = matches.stream()
                .map(seed -> new CropDefinition(seed.getCrop().getItemId(), seed.getItemId(), seed.getPlantingId()))
                .toList();
        assertEquals(2, definitions.size());
        assertTrue(definitions.contains(new CropDefinition(101, 201, "Carrot")));
        assertTrue(definitions.contains(new CropDefinition(102, 203, "Corn")));
        assertEquals(1, statistics.getPrepareStatementCount());
        assertEquals(List.of(201L), service.findSeedsByExtraDropItemId(302).stream()
                .map(FarmCropSeed::getItemId).toList());
    }

    @Test
    void returnsEmptyForUnknownGameIds() {
        assertTrue(service.findByCropItemId(999).isEmpty());
        assertTrue(service.findDefinitionBySeedItemId(999).isEmpty());
        assertTrue(service.findSeedsByExtraDropItemId(999).isEmpty());
    }
}
