package com.associago.inventory.repository;

import com.associago.inventory.InventoryItem;
import org.springframework.data.repository.CrudRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface InventoryItemRepository extends CrudRepository<InventoryItem, Long> {
    java.util.List<InventoryItem> findByAssociationId(Long associationId);
}
