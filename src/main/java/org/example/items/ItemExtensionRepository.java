package org.example.items;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

import java.util.List;

@NoRepositoryBean
public interface ItemExtensionRepository<T extends ItemExtension> extends JpaRepository<T, Long> {
    boolean existsByItem(Item item);

    List<T> findAllByItem(Item item);

    boolean existsByItem_ItemId(long itemId);
}
