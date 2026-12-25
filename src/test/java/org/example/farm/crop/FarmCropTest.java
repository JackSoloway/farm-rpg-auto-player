package org.example.farm.crop;

import jakarta.persistence.EntityManager;
import org.example.farm.CropDefinition;
import org.example.items.Item;
import org.example.items.role.ItemRoleService;
import org.hibernate.SessionFactory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.example.items.role.ItemRole.*;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:farm-crop-test",
        "spring.jpa.hibernate.ddl-auto=update", "spring.jpa.show-sql=false",
        "spring.jpa.properties.hibernate.generate_statistics=true"})
@Transactional
class FarmCropTest {
    @Autowired
    private EntityManager entityManager;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private ItemRoleService roles;

    @Test
    void loadsSeedsAndDropsUsingInternalKeys() {
        var crop = save(new FarmCrop(item(101)));
        var seed = save(new FarmCropSeed(item(201), crop, " Carrot "));
        save(new FarmCropSeed(item(202), crop, "SuperCarrot"));
        save(new FarmCropExtraDrop(item(301), seed));
        save(new FarmCropExtraDrop(item(302), seed));
        entityManager.flush();
        entityManager.clear();

        var saved = entityManager.find(FarmCrop.class, crop.getId());
        assertEquals(101, saved.getItemId());
        assertEquals(2, saved.getSeeds().size());
        var first = entityManager.find(FarmCropSeed.class, seed.getId());
        assertSame(saved, first.getCrop());
        assertEquals("Carrot", first.getPlantingId());
        assertEquals(201, first.getItemId());
        assertEquals(2, first.getExtraDrops().size());
        assertTrue(first.getExtraDrops().stream().allMatch(drop -> drop.getSeed() == first));
        assertEquals(saved.getItem().getId(), jdbc.queryForObject(
                "select item_ref_id from farm_crops where id = ?", Long.class, saved.getId()));
    }

    @Test
    void fetchesAllRequestedRolesInOneStatement() {
        var crop = save(new FarmCrop(item(101)));
        var seed = save(new FarmCropSeed(item(201), crop, "Carrot"));
        save(new FarmCropExtraDrop(item(301), seed));
        item(401);
        entityManager.flush();
        entityManager.clear();
        var stats = entityManager.getEntityManagerFactory().unwrap(SessionFactory.class).getStatistics();
        long before = stats.getPrepareStatementCount();
        var result = roles.getRoles(List.of(101L, 201L, 301L, 401L, 999L, 101L));
        assertEquals(before + 1, stats.getPrepareStatementCount());
        assertEquals(Map.of(101L, Set.of(FARM_CROP), 201L, Set.of(FARM_SEED),
                301L, Set.of(FARM_EXTRA_DROP), 401L, Set.of(), 999L, Set.of()), result);
        assertTrue(roles.getRoles(List.of()).isEmpty());
        assertTrue(roles.hasRole(crop.getItem(), FARM_CROP));
        assertFalse(roles.hasRole(crop.getItem(), FARM_SEED));
    }

    @Test
    void sharedDropHasOneRoleUntilLastLinkIsRemoved() {
        var crop = save(new FarmCrop(item(101)));
        var seed = save(new FarmCropSeed(item(201), crop, "Carrot"));
        var other = save(new FarmCropSeed(item(202), crop, "SuperCarrot"));
        var drop = item(301);
        var first = save(new FarmCropExtraDrop(drop, seed));
        var second = save(new FarmCropExtraDrop(drop, other));
        entityManager.flush();
        assertEquals(List.of(drop), roles.getItemsByRole(FARM_EXTRA_DROP));

        entityManager.remove(first);
        entityManager.flush();
        assertEquals(Set.of(FARM_EXTRA_DROP), roles.getRoles(drop));

        entityManager.remove(second);
        entityManager.flush();
        assertTrue(roles.getRoles(301).isEmpty());
        assertNotNull(entityManager.find(Item.class, drop.getId()));
    }

    @Test
    void enforcesUniqueItemsAndDropPairsAndForeignKeys() {
        var crop = save(new FarmCrop(item(101)));
        var seed = save(new FarmCropSeed(item(201), crop, "Carrot"));
        var drop = item(301);
        save(new FarmCropExtraDrop(drop, seed));
        entityManager.flush();

        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(
                "insert into farm_crops (item_ref_id) values (?)", crop.getItem().getId()));
        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(
                "insert into farm_seeds (item_ref_id, crop_id, planting_id) values (?, ?, 'Other')",
                seed.getItem().getId(), crop.getId()));
        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(
                "insert into farm_crop_extra_drops (item_ref_id, seed_id) values (?, ?)", drop.getId(), seed.getId()));
        assertThrows(DataIntegrityViolationException.class, () -> jdbc.update(
                "insert into farm_crops (item_ref_id) values (-1)"));
    }

    @Test
    void rejectsNonPositiveMultiplierBeforeAttachingSeed() {
        var crop = new FarmCrop(item(101));
        var seed = item(201);
        assertThrows(IllegalArgumentException.class, () -> new FarmCropSeed(seed, crop, null, 0, true));
        assertThrows(IllegalArgumentException.class, () -> new CropDefinition(101, 201, null, -1, false));
        assertTrue(crop.getSeeds().isEmpty());
    }

    @Test
    void rejectsBlankPlantingId() {
        var crop = new FarmCrop(item(101));
        var item = item(201);
        assertThrows(IllegalArgumentException.class, () -> new FarmCropSeed(item, crop, "  "));
        assertTrue(crop.getSeeds().isEmpty());
    }

    private Item item(long gameId) {
        return save(new Item(gameId, "Item " + gameId));
    }

    private <T> T save(T entity) {
        entityManager.persist(entity);
        return entity;
    }
}
