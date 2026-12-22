package org.example.farm.crop;

import jakarta.persistence.*;
import org.example.items.Item;
import org.example.items.ItemExtension;

import java.util.Objects;

@Entity
@Table(name = "farm_crop_extra_drops", uniqueConstraints = @UniqueConstraint(columnNames = {"seed_id", "item_ref_id"}))
public class FarmCropExtraDrop extends ItemExtension {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seed_id", nullable = false)
    private FarmCropSeed seed;

    protected FarmCropExtraDrop() {
    }

    public FarmCropExtraDrop(Item item, FarmCropSeed seed) {
        super(item);
        this.seed = Objects.requireNonNull(seed, "seed");
        seed.getExtraDrops().add(this);
    }

    public FarmCropSeed getSeed() {
        return seed;
    }
}
