package org.example.items.role;

import org.example.items.Item;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface ItemRoleRepository extends Repository<Item, Long> {
    @Query(value = """
            SELECT i.item_id AS itemId, r.role_code AS roleCode
            FROM items i JOIN item_roles r ON r.item_ref_id = i.id
            WHERE i.item_id IN (:ids)
            """, nativeQuery = true)
    List<RoleRow> findRoles(@Param("ids") Collection<Long> ids);

    @Query(value = """
            SELECT i.* FROM items i JOIN item_roles r ON r.item_ref_id = i.id
            WHERE r.role_code = :code ORDER BY i.item_id
            """, nativeQuery = true)
    List<Item> findItemsByRole(@Param("code") String code);

    interface RoleRow {
        long getItemId();

        String getRoleCode();
    }
}
