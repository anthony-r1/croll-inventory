package com.croll.inventory.repository;

import com.croll.inventory.model.Product;
import com.croll.inventory.model.ProductStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ProductRepository extends JpaRepository<Product, UUID> {

    Optional<Product> findByBarcode(String barcode);

    Optional<Product> findBySku(String sku);

    List<Product> findByCategoryId(UUID categoryId);

    List<Product> findByStatus(ProductStatus status);

    @Query("SELECT p FROM Product p WHERE " +
           "(:query IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', :query, '%')) OR LOWER(p.sku) LIKE LOWER(CONCAT('%', :query, '%')) OR p.barcode LIKE CONCAT('%', :query, '%')) AND " +
           "(:categoryId IS NULL OR p.category.id = :categoryId) AND " +
           "(:minWeight IS NULL OR p.unitWeightKg >= :minWeight) AND " +
           "(:maxWeight IS NULL OR p.unitWeightKg <= :maxWeight) AND " +
           "(:status IS NULL OR p.status = :status)")
    List<Product> searchProducts(
            @Param("query") String query,
            @Param("categoryId") UUID categoryId,
            @Param("minWeight") BigDecimal minWeight,
            @Param("maxWeight") BigDecimal maxWeight,
            @Param("status") ProductStatus status
    );

    @Query("SELECT p FROM Product p WHERE p.stockCurrent <= p.stockMin")
    List<Product> findCriticalStockProducts();

    @Query("SELECT COUNT(p) FROM Product p")
    long countTotalProducts();

    @Query("SELECT COALESCE(SUM(p.stockCurrent * p.unitWeightKg), 0) FROM Product p")
    BigDecimal sumTotalWeightInWarehouse();

    @Query("SELECT COALESCE(SUM(p.stockCurrent * p.unitPrice), 0) FROM Product p")
    BigDecimal sumTotalInventoryValue();
}
