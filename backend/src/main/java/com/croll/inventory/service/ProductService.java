package com.croll.inventory.service;

import com.croll.inventory.dto.ProductRequestDto;
import com.croll.inventory.dto.ProductResponseDto;
import com.croll.inventory.dto.ScanResultDto;
import com.croll.inventory.exception.ResourceNotFoundException;
import com.croll.inventory.model.Category;
import com.croll.inventory.model.Product;
import com.croll.inventory.model.ProductStatus;
import com.croll.inventory.repository.CategoryRepository;
import com.croll.inventory.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    @Transactional(readOnly = true)
    public List<ProductResponseDto> getAllProducts() {
        return productRepository.findAll().stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public ProductResponseDto getProductById(UUID id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));
        return mapToResponse(product);
    }

    @Transactional(readOnly = true)
    public List<ProductResponseDto> searchAndFilter(
            String query,
            UUID categoryId,
            BigDecimal minWeight,
            BigDecimal maxWeight,
            ProductStatus status
    ) {
        return productRepository.searchProducts(query, categoryId, minWeight, maxWeight, status).stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public ScanResultDto scanProduct(String barcodeOrSku) {
        String cleanCode = barcodeOrSku.trim();
        Optional<Product> optionalProduct = productRepository.findByBarcode(cleanCode);
        if (optionalProduct.isEmpty()) {
            optionalProduct = productRepository.findBySku(cleanCode);
        }

        if (optionalProduct.isEmpty()) {
            return ScanResultDto.builder()
                    .success(false)
                    .scannedBarcode(cleanCode)
                    .message("Código no reconocido en el sistema Croll. Verifique el código o registre un nuevo producto.")
                    .recommendedAction("REGISTER_NEW")
                    .build();
        }

        Product product = optionalProduct.get();
        product.setLastScannedAt(OffsetDateTime.now());
        productRepository.save(product);

        String action = "NONE";
        if (product.getStockCurrent() <= product.getStockMin()) {
            action = "RESTOCK_URGENT";
        } else {
            action = "READY_FOR_DISPATCH_OR_INBOUND";
        }

        return ScanResultDto.builder()
                .success(true)
                .scannedBarcode(cleanCode)
                .message("Producto identificado exitosamente con escáner.")
                .product(mapToResponse(product))
                .recommendedAction(action)
                .build();
    }

    @Transactional
    public ProductResponseDto createProduct(ProductRequestDto dto) {
        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no válida con ID: " + dto.getCategoryId()));

        Product product = Product.builder()
                .sku(dto.getSku())
                .barcode(dto.getBarcode())
                .name(dto.getName())
                .description(dto.getDescription())
                .category(category)
                .unitWeightKg(dto.getUnitWeightKg())
                .unitPrice(dto.getUnitPrice())
                .stockCurrent(dto.getStockCurrent() != null ? dto.getStockCurrent() : 0)
                .stockMin(dto.getStockMin() != null ? dto.getStockMin() : 5)
                .stockMax(dto.getStockMax() != null ? dto.getStockMax() : 1000)
                .brand(dto.getBrand())
                .model(dto.getModel())
                .batchNumber(dto.getBatchNumber())
                .imageUrl(dto.getImageUrl())
                .build();

        product = productRepository.save(product);
        return mapToResponse(product);
    }

    @Transactional
    public ProductResponseDto updateProduct(UUID id, ProductRequestDto dto) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Producto no encontrado con ID: " + id));

        Category category = categoryRepository.findById(dto.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Categoría no válida con ID: " + dto.getCategoryId()));

        product.setSku(dto.getSku());
        product.setBarcode(dto.getBarcode());
        product.setName(dto.getName());
        product.setDescription(dto.getDescription());
        product.setCategory(category);
        product.setUnitWeightKg(dto.getUnitWeightKg());
        product.setUnitPrice(dto.getUnitPrice());
        if (dto.getStockCurrent() != null) product.setStockCurrent(dto.getStockCurrent());
        if (dto.getStockMin() != null) product.setStockMin(dto.getStockMin());
        if (dto.getStockMax() != null) product.setStockMax(dto.getStockMax());
        product.setBrand(dto.getBrand());
        product.setModel(dto.getModel());
        product.setBatchNumber(dto.getBatchNumber());
        if (dto.getImageUrl() != null && !dto.getImageUrl().isBlank()) {
            product.setImageUrl(dto.getImageUrl());
        }

        product = productRepository.save(product);
        return mapToResponse(product);
    }

    @Transactional
    public void deleteProduct(UUID id) {
        if (!productRepository.existsById(id)) {
            throw new ResourceNotFoundException("Producto no encontrado con ID: " + id);
        }
        productRepository.deleteById(id);
    }

    public ProductResponseDto mapToResponse(Product product) {
        BigDecimal totalWeight = product.getUnitWeightKg()
                .multiply(BigDecimal.valueOf(product.getStockCurrent()));
        BigDecimal totalValue = product.getUnitPrice()
                .multiply(BigDecimal.valueOf(product.getStockCurrent()));

        return ProductResponseDto.builder()
                .id(product.getId())
                .sku(product.getSku())
                .barcode(product.getBarcode())
                .name(product.getName())
                .description(product.getDescription())
                .categoryId(product.getCategory() != null ? product.getCategory().getId() : null)
                .categoryName(product.getCategory() != null ? product.getCategory().getName() : "")
                .categoryCode(product.getCategory() != null ? product.getCategory().getCode() : "")
                .unitWeightKg(product.getUnitWeightKg())
                .totalWeightKg(totalWeight)
                .unitPrice(product.getUnitPrice())
                .totalValue(totalValue)
                .stockCurrent(product.getStockCurrent())
                .stockMin(product.getStockMin())
                .stockMax(product.getStockMax())
                .status(product.getStatus())
                .brand(product.getBrand())
                .model(product.getModel())
                .batchNumber(product.getBatchNumber())
                .imageUrl(product.getImageUrl())
                .lastScannedAt(product.getLastScannedAt())
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }
}
