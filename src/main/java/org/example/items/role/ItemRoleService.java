package org.example.items.role;

import org.example.items.Item;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Service
@Transactional(readOnly = true)
public class ItemRoleService {
    private final ItemRoleRepository repository;

    public ItemRoleService(ItemRoleRepository repository) {
        this.repository = repository;
    }

    public Set<ItemRole> getRoles(Item item) {
        return getRoles(item.getItemId());
    }

    public Set<ItemRole> getRoles(long itemId) {
        return getRoles(Set.of(itemId)).get(itemId);
    }

    public boolean hasRole(Item item, ItemRole role) {
        return getRoles(item).contains(role);
    }

    public List<Item> getItemsByRole(ItemRole role) {
        return repository.findItemsByRole(role.name());
    }

    /** Keys are game IDs. Unknown items and items without roles both yield an empty set. */
    public Map<Long, Set<ItemRole>> getRoles(Collection<Long> itemIds) {
        if (itemIds.isEmpty()) {
            return Map.of();
        }

        Map<Long, Set<ItemRole>> result = new HashMap<>();

        for (Long id : itemIds) {
            result.put(id, EnumSet.noneOf(ItemRole.class));
        }

        for (var row : repository.findRoles(result.keySet())) {
            result.get(row.getItemId()).add(ItemRole.valueOf(row.getRoleCode()));
        }

        return result;
    }
}
