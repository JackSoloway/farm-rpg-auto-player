package org.example.farm.crop;

import jakarta.persistence.*;
import org.example.items.Item;
import org.example.items.ItemExtension;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "farm_crops", uniqueConstraints = @UniqueConstraint(columnNames = "item_ref_id"))
public class FarmCrop extends ItemExtension {
    @OneToMany(mappedBy = "crop")
    private List<FarmCropSeed> seeds = new ArrayList<>();

    protected FarmCrop() {
    }

    public FarmCrop(Item item) {
        super(item);
    }

    public List<FarmCropSeed> getSeeds() {
        return seeds;
    }
}
