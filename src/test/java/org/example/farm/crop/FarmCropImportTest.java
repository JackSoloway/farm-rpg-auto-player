package org.example.farm.crop;

import jakarta.persistence.EntityManagerFactory;
import org.example.items.*;
import org.example.items.role.ItemRoleService;
import org.example.security.JwtService;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.FilterChainProxy;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.*;

import static org.example.items.role.ItemRole.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = {"spring.datasource.url=jdbc:h2:mem:crop-import",
        "spring.jpa.hibernate.ddl-auto=create-drop", "spring.jpa.show-sql=false",
        "spring.jpa.properties.hibernate.generate_statistics=true"})
class FarmCropImportTest {
    private static final String HEADER = "cropItemId;cropName;cropMultiplier;seedItemId;seedName;"
            + "purchasableSeed;plantingId;extraDropItemIds;sacrificingId;matchStatus\n";
    private static final String ROW = "1;Carrot;10;2;Seeds;false;;3|5;altar;matched\n";
    private static final String ADD = "/farm/crops";
    private static final String RELOAD = ADD + "/reload";
    @TempDir
    static Path directory;
    @Autowired
    private ItemRepository items;
    @Autowired
    private FarmCropRepository crops;
    @Autowired
    private FarmCropSeedRepository seeds;
    @Autowired
    private FarmCropExtraDropRepository drops;
    @Autowired
    private FarmCropInitializer initializer;
    @Autowired
    private FarmCropImportService importer;
    @Autowired
    private ItemCatalogStore store;
    @Autowired
    private ItemRoleService roles;
    @Autowired
    private CropCsv csv;
    private Statistics statistics;
    private Path file;

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry properties) {
        properties.add("farm.crops.file", () -> directory.resolve("crops.csv").toString());
    }

    @BeforeEach
    void reset(@Autowired EntityManagerFactory factory) throws IOException {
        statistics = factory.unwrap(SessionFactory.class).getStatistics();
        drops.deleteAllInBatch();
        seeds.deleteAllInBatch();
        crops.deleteAllInBatch();
        items.deleteAllInBatch();
        file = directory.resolve("crops.csv");
        Files.writeString(file, HEADER + ROW);
    }

    @Test
    void importsExternalCatalogAndReloadsInThreeQueries() {
        var entries = new CropCsv("data/farm/crops.csv").read();
        Set<Long> ids = new HashSet<>();

        for (var entry : entries) {
            ids.add(entry.cropItemId());
            ids.add(entry.seedItemId());
            ids.addAll(entry.extraDropItemIds());
        }

        items.saveAll(ids.stream().map(id -> new Item(id, "Item " + id)).toList());
        assertEquals(entries.size(), importer.importCsv(entries).added());
        assertEquals(Set.of(FARM_CROP, FARM_EXTRA_DROP), roles.getRoles(159));
        statistics.clear();
        assertEquals(new FarmCropImportService.Counts(entries.size(), 0, 0), importer.importCsv(entries));
        assertEquals(3, statistics.getPrepareStatementCount());
        assertEquals(entries.size(), seeds.count());
    }

    @Test
    void initializesOnStartupAndOnlyReloadsExplicitly() throws IOException {
        prepareItems();
        initializer.onStartup();
        var seed = seeds.findByItem_ItemId(2).orElseThrow();
        assertNull(seed.getPlantingId());
        assertEquals("altar", seed.getSacrificingId());
        assertEquals(10, seed.getCropMultiplier());
        assertFalse(seed.isPurchasableSeed());
        assertEquals(2, drops.count());
        Files.writeString(file, HEADER + "1;Carrot;1;2;Seeds;true;Mega Carrot;5|6;;matched");
        initializer.onStartup();
        assertEquals(10, seeds.findByItem_ItemId(2).orElseThrow().getCropMultiplier());
        assertEquals(1, importer.importCsv(csv.read()).updated());
        var updated = seeds.findByItem_ItemId(2).orElseThrow();
        assertEquals(seed.getId(), updated.getId());
        assertEquals(1, updated.getCropMultiplier());
        assertTrue(updated.isPurchasableSeed());
        assertEquals("Mega Carrot", updated.getPlantingId());
        assertNull(updated.getSacrificingId());
        assertTrue(roles.getRoles(3).isEmpty());
        assertEquals(Set.of(FARM_EXTRA_DROP), roles.getRoles(6));
        assertEquals(2, drops.count());
    }

    @Test
    void retriesAfterItemCatalogCommit() {
        initializer.onStartup();
        store.update(List.of(new ItemPageParser.ParsedItem(1, "Carrot", null)));
        assertEquals(0, crops.count());
        store.update(List.of(new ItemPageParser.ParsedItem(2, "Seeds", null),
                new ItemPageParser.ParsedItem(3, "Gold", null), new ItemPageParser.ParsedItem(5, "Drop", null)));
        assertEquals(1, seeds.count());
        assertEquals(2, drops.count());
    }

    @Test
    void rollsBackEarlierInsertsOnManualConflict() {
        prepareItems();
        importer.add(entry(1, 4, 3));
        var first = entry(5, 2, 3);
        assertThrows(ResponseStatusException.class, () -> importer.importCsv(List.of(first, entry(1, 4, 6))));
        assertEquals(1, crops.count());
        assertEquals(1, seeds.count());
        assertEquals(1, drops.count());
        assertEquals(1, importer.importCsv(List.of(first)).added());
        assertEquals(2, seeds.count());
        assertEquals(2, drops.count());
        assertThrows(ResponseStatusException.class, () -> importer.importCsv(List.of(entry(1, 2, 3))));
    }

    @Test
    void rejectsUnknownItemsDuplicateSeedsAndIncompatibleRoles() {
        prepareItems();
        var row = entry(1, 2, 3);
        assertThrows(IllegalArgumentException.class, () -> importer.add(entry(1, 2, 99)));
        assertThrows(ResponseStatusException.class, () -> importer.importCsv(List.of(row, row)));
        assertThrows(ResponseStatusException.class, () -> importer.importCsv(List.of(row, entry(5, 3, 6))));
        importer.add(row);
        assertThrows(ResponseStatusException.class, () -> importer.add(entry(2, 4, 5)));
        assertThrows(ResponseStatusException.class, () -> importer.add(entry(5, 1, 3)));
        assertThrows(ResponseStatusException.class, () -> importer.add(entry(5, 4, 2)));
        assertEquals(1, seeds.count());
    }

    @Test
    void rejectsMalformedCsv() throws IOException {
        for (String content : List.of("wrong", HEADER, HEADER + "1;2", HEADER + ROW.replace("false", "no"),
                HEADER + ROW.replace("10", "0"), HEADER + ROW.replace("3|5", "3|3"), HEADER + ROW.replace("3|5", "3|"))) {
            Files.writeString(file, content);
            assertThrows(IllegalArgumentException.class, csv::read);
        }
    }

    @Test
    void restrictsBothWritesToAdmins(@Autowired WebApplicationContext context, @Autowired FilterChainProxy security,
                                    @Autowired JwtService jwt, @Autowired UserDetailsService users) throws Exception {
        prepareItems();
        MockMvc mvc = MockMvcBuilders.webAppContextSetup(context).addFilters(security).build();
        String admin = "Bearer " + jwt.createToken(users.loadUserByUsername("admin"));
        String player = "Bearer " + jwt.createToken(users.loadUserByUsername("player"));
        String body = """
                {"cropItemId":1,"seedItemId":4,"cropMultiplier":1,"purchasableSeed":true}
                """;

        for (String path : List.of(ADD, RELOAD)) {
            mvc.perform(post(path).servletPath(path).header("Authorization", player)
                    .contentType("application/json").content(body)).andExpect(status().isForbidden());
        }

        assertEquals(0, seeds.count());
        mvc.perform(post(ADD).servletPath(ADD).header("Authorization", admin)
                .contentType("application/json").content(body.replace("true", "null")))
                .andExpect(status().isBadRequest());
        mvc.perform(post(ADD).servletPath(ADD).header("Authorization", admin)
                .contentType("application/json").content(body)).andExpect(status().isCreated());
        mvc.perform(post(ADD).servletPath(ADD).header("Authorization", admin)
                .contentType("application/json").content(body)).andExpect(status().isConflict());
        mvc.perform(post(RELOAD).servletPath(RELOAD).header("Authorization", admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.added").value(1));
        assertEquals(2, seeds.count());
        Files.writeString(file, HEADER + ROW.replace("false", "invalid"));
        mvc.perform(post(RELOAD).servletPath(RELOAD).header("Authorization", admin))
                .andExpect(status().isBadRequest());
        Files.delete(file);
        mvc.perform(post(RELOAD).servletPath(RELOAD).header("Authorization", admin))
                .andExpect(status().isServiceUnavailable());
    }

    private void prepareItems() {
        items.saveAll(List.of(1L, 2L, 3L, 4L, 5L, 6L).stream().map(id -> new Item(id, "Item " + id)).toList());
    }

    private CropEntry entry(long crop, long seed, long drop) {
        return new CropEntry(crop, seed, 1, true, null, List.of(drop), null);
    }
}
