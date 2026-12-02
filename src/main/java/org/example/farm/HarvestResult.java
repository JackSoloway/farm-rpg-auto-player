package org.example.farm;

/** A confirmed harvest that released the worker's plots. Counts actual credited items, not lost overflow. */
public record HarvestResult(long collected) {
    public HarvestResult {
        if (collected < 0) {
            throw new IllegalArgumentException("Negative harvest");
        }
    }
}
