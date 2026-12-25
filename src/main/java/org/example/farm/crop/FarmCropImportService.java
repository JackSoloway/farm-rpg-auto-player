package org.example.farm.crop;

import org.example.items.Item;
import org.example.items.ItemRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class FarmCropImportService {
    private final ItemRepository items;
    private final FarmCropRepository crops;
    private final FarmCropSeedRepository seeds;
    private final FarmCropExtraDropRepository drops;

    public FarmCropImportService(ItemRepository items, FarmCropRepository crops, FarmCropSeedRepository seeds,
                                 FarmCropExtraDropRepository drops) {
        this.items = items;
        this.crops = crops;
        this.seeds = seeds;
        this.drops = drops;
    }

    @Transactional
    public Counts add(CropEntry entry) {
        return save(List.of(entry), false);
    }

    @Transactional
    public Counts importCsv(List<CropEntry> entries) {
        return save(entries, true);
    }

    private Counts save(List<CropEntry> entries, boolean csv) {
        Set<Long> harvestIds = new HashSet<>();
        Set<Long> seedIds = new HashSet<>();

        for (var entry : entries) {
            if (!seedIds.add(entry.seedItemId())) {
                throw conflict("Duplicate seed", entry.seedItemId());
            }

            harvestIds.add(entry.cropItemId());
            harvestIds.addAll(entry.extraDropItemIds());
        }

        // Lock shared items before reading roles, including when no extension exists yet.
        Set<Long> required = new TreeSet<>(harvestIds);
        required.addAll(seedIds);
        var catalog = items.findByItemIdInOrderByItemId(required).stream()
                .collect(Collectors.toMap(Item::getItemId, Function.identity()));
        required.removeAll(catalog.keySet());

        if (!required.isEmpty()) {
            throw new IllegalArgumentException("Unknown item IDs: " + required);
        }

        var byCrop = crops.findAll().stream().collect(Collectors.toMap(FarmCrop::getItemId, Function.identity()));
        var bySeed = seeds.findAll().stream().collect(Collectors.toMap(FarmCropSeed::getItemId, Function.identity()));
        harvestIds.addAll(byCrop.keySet());
        seedIds.addAll(bySeed.keySet());

        for (var seed : bySeed.values()) {
            seed.getExtraDrops().forEach(drop -> harvestIds.add(drop.getItemId()));
        }

        harvestIds.retainAll(seedIds);

        if (!harvestIds.isEmpty()) {
            throw conflict("Incompatible seed and harvest roles", harvestIds.iterator().next());
        }

        int added = 0;
        int updated = 0;

        for (var entry : entries) {
            var seed = bySeed.get(entry.seedItemId());

            if (seed == null) {
                var crop = byCrop.computeIfAbsent(entry.cropItemId(), id -> crops.save(new FarmCrop(catalog.get(id))));
                seed = seeds.save(new FarmCropSeed(catalog.get(entry.seedItemId()), crop, entry, csv));
                added++;
            } else {
                if (!csv || seed.getCrop().getItemId() != entry.cropItemId()) {
                    throw conflict("Seed already assigned", entry.seedItemId());
                }

                if (entry.equals(snapshot(seed))) {
                    continue;
                }

                if (!seed.isCsvManaged()) {
                    throw conflict("Cannot replace manual entry", entry.seedItemId());
                }

                seed.updateFromCsv(entry);
                updated++;
            }

            syncDrops(seed, entry.extraDropItemIds(), catalog);
        }

        return new Counts(entries.size(), added, updated);
    }

    private CropEntry snapshot(FarmCropSeed seed) {
        return new CropEntry(seed.getCrop().getItemId(), seed.getItemId(), seed.getCropMultiplier(),
                seed.isPurchasableSeed(), seed.getPlantingId(),
                seed.getExtraDrops().stream().map(FarmCropExtraDrop::getItemId).toList(), seed.getSacrificingId());
    }

    private void syncDrops(FarmCropSeed seed, List<Long> ids, Map<Long, Item> catalog) {
        var missing = new HashSet<>(ids);
        var iterator = seed.getExtraDrops().iterator();

        while (iterator.hasNext()) {
            var drop = iterator.next();

            if (!missing.remove(drop.getItemId())) {
                iterator.remove();
                drops.delete(drop);
            }
        }

        for (long id : missing) {
            drops.save(new FarmCropExtraDrop(catalog.get(id), seed));
        }
    }

    private ResponseStatusException conflict(String reason, long id) {
        return new ResponseStatusException(HttpStatus.CONFLICT, reason + ": " + id);
    }

    public record Counts(int found, int added, int updated) {
    }
}
