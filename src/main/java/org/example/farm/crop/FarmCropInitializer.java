package org.example.farm.crop;

import org.example.items.ItemCatalogStore;
import org.example.items.ItemRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.transaction.PlatformTransactionManager;

import static org.springframework.transaction.TransactionDefinition.PROPAGATION_REQUIRES_NEW;

@Component
class FarmCropInitializer {
    private static final Logger log = LoggerFactory.getLogger(FarmCropInitializer.class);
    private final ItemRepository items;
    private final FarmCropSeedRepository seeds;
    private final FarmCropImportService importer;
    private final CropCsv csv;
    private final TransactionTemplate transaction;

    FarmCropInitializer(ItemRepository items, FarmCropSeedRepository seeds, FarmCropImportService importer,
                        CropCsv csv, PlatformTransactionManager manager) {
        this.items = items;
        this.seeds = seeds;
        this.importer = importer;
        this.csv = csv;
        transaction = new TransactionTemplate(manager);
        transaction.setPropagationBehavior(PROPAGATION_REQUIRES_NEW);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        initialize();
    }

    @TransactionalEventListener(ItemCatalogStore.Counts.class)
    public void afterCatalogUpdate() {
        initialize();
    }

    private void initialize() {
        try {
            transaction.executeWithoutResult(status -> {
                if (!seeds.existsByCsvManagedTrue() && items.count() > 0) {
                    importer.importCsv(csv.read());
                }
            });
        } catch (RuntimeException e) {
            log.warn("Farm catalog initialization deferred: {}", e.getMessage());
        }
    }
}
