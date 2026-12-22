package org.example.farm.crop;

import jakarta.persistence.*;
import org.example.items.Item;
import org.example.items.ItemExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Entity
@Table(name = "farm_seeds", uniqueConstraints = @UniqueConstraint(columnNames = "item_ref_id"))
public class FarmCropSeed extends ItemExtension {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "crop_id", nullable = false)
    private FarmCrop crop;
    @Column(name = "planting_id", nullable = false)
    private String plantingId;
    @OneToMany(mappedBy = "seed")
    private List<FarmCropExtraDrop> extraDrops = new ArrayList<>();

    protected FarmCropSeed() {
    }

    public FarmCropSeed(Item item, FarmCrop crop, String plantingId) {
        super(item);
        this.crop = Objects.requireNonNull(crop, "crop");

        if (plantingId == null || plantingId.isBlank()) {
            throw new IllegalArgumentException("Missing planting identifier");
        }

        this.plantingId = plantingId.strip();
        crop.getSeeds().add(this);
    }

    public FarmCrop getCrop() {
        return crop;
    }

    public String getPlantingId() {
        return plantingId;
    }

    public List<FarmCropExtraDrop> getExtraDrops() {
        return extraDrops;
    }
}
