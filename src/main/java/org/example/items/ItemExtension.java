package org.example.items;

import jakarta.persistence.*;

import java.util.Objects;

@MappedSuperclass
public abstract class ItemExtension {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_ref_id", nullable = false)
    private Item item;

    protected ItemExtension() {
    }

    protected ItemExtension(Item item) {
        this.item = Objects.requireNonNull(item, "item");
    }

    public Long getId() {
        return id;
    }

    public Item getItem() {
        return item;
    }

    public long getItemId() {
        return item.getItemId();
    }

    public String getItemName() {
        return item.getItemName();
    }

    public String getImgSrc() {
        return item.getImgSrc();
    }
}
