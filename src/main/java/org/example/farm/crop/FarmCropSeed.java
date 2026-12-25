package org.example.farm.crop;

import jakarta.persistence.*;
import org.example.items.Item;
import org.example.items.ItemExtension;
import org.hibernate.annotations.ColumnDefault;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

@Entity
@Table(name = "farm_seeds", uniqueConstraints = @UniqueConstraint(columnNames = "item_ref_id"))
public class FarmCropSeed extends ItemExtension {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "crop_id", nullable = false)
    private FarmCrop crop;
    @Column(name = "planting_id")
    private String plantingId;
    @Column(name = "crop_multiplier", nullable = false)
    @ColumnDefault("1")
    private int cropMultiplier;
    @Column(name = "purchasable_seed", nullable = false)
    @ColumnDefault("true")
    private boolean purchasableSeed;
    @Column(name = "sacrificing_id")
    private String sacrificingId;
    @Column(name = "csv_managed", nullable = false)
    @ColumnDefault("false")
    private boolean csvManaged;
    @OneToMany(mappedBy = "seed")
    private List<FarmCropExtraDrop> extraDrops = new ArrayList<>();

    protected FarmCropSeed() {
    }

    public FarmCropSeed(Item item, FarmCrop crop, String plantingId) {
        this(item, crop, plantingId, 1, true);
    }

    public FarmCropSeed(Item item, FarmCrop crop, String plantingId, int cropMultiplier, boolean purchasableSeed) {
        super(item);
        this.crop = Objects.requireNonNull(crop, "crop");

        if (plantingId != null && plantingId.isBlank()) {
            throw new IllegalArgumentException("Missing planting identifier");
        }

        if (cropMultiplier <= 0) {
            throw new IllegalArgumentException("Crop multiplier must be positive");
        }

        this.plantingId = plantingId == null ? null : plantingId.strip();
        this.cropMultiplier = cropMultiplier;
        this.purchasableSeed = purchasableSeed;
        crop.getSeeds().add(this);
    }

    FarmCropSeed(Item item, FarmCrop crop, CropEntry entry, boolean csvManaged) {
        this(item, crop, entry.plantingId(), entry.cropMultiplier(), entry.purchasableSeed());
        this.sacrificingId = entry.sacrificingId();
        this.csvManaged = csvManaged;
    }

    public FarmCrop getCrop() {
        return crop;
    }

    public String getPlantingId() {
        return plantingId;
    }

    public int getCropMultiplier() {
        return cropMultiplier;
    }

    public boolean isPurchasableSeed() {
        return purchasableSeed;
    }

    public List<FarmCropExtraDrop> getExtraDrops() {
        return extraDrops;
    }

    public String getSacrificingId() {
        return sacrificingId;
    }

    boolean isCsvManaged() {
        return csvManaged;
    }

    void updateFromCsv(CropEntry entry) {
        this.plantingId = entry.plantingId();
        this.cropMultiplier = entry.cropMultiplier();
        this.purchasableSeed = entry.purchasableSeed();
        this.sacrificingId = entry.sacrificingId();
    }
}
