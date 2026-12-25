package org.example.items;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long> {
    Optional<Item> findByItemId(long itemId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    List<Item> findByItemIdInOrderByItemId(Collection<Long> itemIds);
}
