-- ==============================================================================
-- INVENTARIOS CROLL - ESQUEMA DE BASE DE DATOS POSTGRESQL (PRODUCTION READY)
-- Sistema de Gestión y Control de Inventarios, Pesaje, Escáner y Alertas
-- ==============================================================================

-- 1. EXTENSIONES Y CONFIGURACIÓN
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. TABLA DE USUARIOS Y ROLES
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL DEFAULT 'OPERATOR' CHECK (role IN ('ADMIN', 'WAREHOUSE_MANAGER', 'OPERATOR', 'AUDITOR')),
    avatar_url VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABLA DE CATEGORÍAS (TECNOLOGÍA & ELECTRÓNICA)
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(30) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon_tag VARCHAR(50) DEFAULT 'cpu',
    weight_unit VARCHAR(10) DEFAULT 'KG' CHECK (weight_unit IN ('KG', 'TN', 'G', 'LB')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. TABLA DE ALMACENES Y UBICACIONES (SECCIONES, ESTANTES Y NIVELES)
CREATE TABLE IF NOT EXISTS warehouse_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    zone_code VARCHAR(30) NOT NULL,
    zone_name VARCHAR(100) NOT NULL,
    rack_number VARCHAR(30) NOT NULL,
    shelf_level VARCHAR(30) NOT NULL,
    location_code VARCHAR(50) UNIQUE NOT NULL,
    max_weight_capacity_kg NUMERIC(12, 2) NOT NULL DEFAULT 5000.00,
    current_weight_kg NUMERIC(12, 2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE,
    CONSTRAINT unique_location UNIQUE (zone_code, rack_number, shelf_level)
);

-- 5. TABLA PRINCIPAL DE PRODUCTOS
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku VARCHAR(60) UNIQUE NOT NULL,
    barcode VARCHAR(100) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    location_id UUID REFERENCES warehouse_locations(id) ON DELETE SET NULL,
    location_code VARCHAR(50) NOT NULL DEFAULT 'SEC-A • EST-01 • NIV-1',
    section_name VARCHAR(100) DEFAULT 'Sección A (Servidores & Redes)',
    rack_code VARCHAR(50) DEFAULT 'Estante 01 (EST-01)',
    shelf_level VARCHAR(50) DEFAULT 'Nivel 1 (Piso/Base)',
    unit_weight_kg NUMERIC(10, 3) NOT NULL DEFAULT 1.000 CHECK (unit_weight_kg >= 0),
    unit_price NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (unit_price >= 0),
    stock_current INT NOT NULL DEFAULT 0 CHECK (stock_current >= 0),
    stock_min INT NOT NULL DEFAULT 5 CHECK (stock_min >= 0),
    stock_max INT NOT NULL DEFAULT 1000 CHECK (stock_max >= stock_min),
    status VARCHAR(30) NOT NULL DEFAULT 'IN_STOCK' CHECK (status IN ('IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'OVERSTOCKED')),
    brand VARCHAR(100),
    model VARCHAR(100),
    batch_number VARCHAR(100),
    image_url VARCHAR(500),
    last_scanned_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. TABLA DE MOVIMIENTOS DE INVENTARIO (KARDEX FÍSICO Y VALORIZADO EN SOLES S/.)
CREATE TABLE IF NOT EXISTS inventory_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    movement_type VARCHAR(20) NOT NULL CHECK (movement_type IN ('INBOUND', 'OUTBOUND', 'ADJUSTMENT', 'TRANSFER', 'RETURN')),
    operation_type VARCHAR(50) DEFAULT 'COMPRA_RECEPCION' CHECK (operation_type IN ('COMPRA_RECEPCION', 'DESPACHO_OPERACION', 'AJUSTE_INVENTARIO', 'DEVOLUCION_PROVEEDOR', 'TRANSFERENCIA_RACK', 'SALDO_INICIAL')),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    quantity INT NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(12, 2) NOT NULL DEFAULT 0.00 CHECK (unit_cost >= 0),
    total_cost NUMERIC(14, 2) GENERATED ALWAYS AS (quantity * unit_cost) STORED,
    unit_weight_kg NUMERIC(10, 3) NOT NULL,
    total_weight_kg NUMERIC(12, 3) GENERATED ALWAYS AS (quantity * unit_weight_kg) STORED,
    previous_stock INT NOT NULL,
    resulting_stock INT NOT NULL,
    balance_cost_avg NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    balance_total_value NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
    valuation_method VARCHAR(20) DEFAULT 'PROMEDIO_PONDERADO',
    operator_id UUID REFERENCES users(id) ON DELETE SET NULL,
    scanned_barcode VARCHAR(100),
    reference_guide VARCHAR(100),
    destination VARCHAR(150),
    origin VARCHAR(150),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. TABLA DE ALERTAS Y NOTIFICACIONES DEL SISTEMA
CREATE TABLE IF NOT EXISTS alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    alert_type VARCHAR(50) NOT NULL CHECK (alert_type IN ('STOCK_OUT', 'STOCK_CRITICAL', 'OVERWEIGHT_LIMIT', 'UNAUTHORIZED_SCAN', 'EXPIRING_SOON')),
    severity VARCHAR(20) NOT NULL DEFAULT 'WARNING' CHECK (severity IN ('INFO', 'WARNING', 'CRITICAL')),
    title VARCHAR(150) NOT NULL,
    message TEXT NOT NULL,
    is_resolved BOOLEAN DEFAULT FALSE,
    resolved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. TABLA DE LOGS DE AUDITORÍA
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action_type VARCHAR(50) NOT NULL,
    entity_name VARCHAR(50) NOT NULL,
    entity_id VARCHAR(100),
    details JSONB,
    ip_address VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- ÍNDICES DE ALTO RENDIMIENTO (OPTIMIZACIÓN PARA BÚSQUEDA Y FILTRADO POR PESO)
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_weight ON products(unit_weight_kg);
CREATE INDEX IF NOT EXISTS idx_products_stock_status ON products(status, stock_current);
CREATE INDEX IF NOT EXISTS idx_movements_created_at ON inventory_movements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_movements_product ON inventory_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_alerts_unresolved ON alerts(is_resolved, severity, created_at DESC);

-- ==============================================================================
-- TRIGGERS Y FUNCIONES AUTOMÁTICAS
-- ==============================================================================

-- Trigger para calcular automáticamente el estado del producto y generar alertas de stock
CREATE OR REPLACE FUNCTION fn_update_product_status_and_alerts()
RETURNS TRIGGER AS $$
BEGIN
    -- 1. Actualizar estado del producto
    IF NEW.stock_current = 0 THEN
        NEW.status := 'OUT_OF_STOCK';
    ELSIF NEW.stock_current <= NEW.stock_min THEN
        NEW.status := 'LOW_STOCK';
    ELSIF NEW.stock_current > NEW.stock_max THEN
        NEW.status := 'OVERSTOCKED';
    ELSE
        NEW.status := 'IN_STOCK';
    END IF;

    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_update_product_status
BEFORE INSERT OR UPDATE OF stock_current, stock_min, stock_max ON products
FOR EACH ROW
EXECUTE FUNCTION fn_update_product_status_and_alerts();

-- Trigger para generar alertas automáticas al insertar o actualizar stock
CREATE OR REPLACE FUNCTION fn_generate_stock_alerts()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.stock_current = 0 AND (OLD.stock_current IS NULL OR OLD.stock_current > 0) THEN
        INSERT INTO alerts (product_id, alert_type, severity, title, message)
        VALUES (
            NEW.id,
            'STOCK_OUT',
            'CRITICAL',
            'Producto Agotado: ' || NEW.name,
            'El producto con SKU ' || NEW.sku || ' se encuentra con stock CERO (0). Requiere reabastecimiento urgente.'
        );
    ELSIF NEW.stock_current <= NEW.stock_min AND (OLD.stock_current IS NULL OR OLD.stock_current > NEW.stock_min) THEN
        INSERT INTO alerts (product_id, alert_type, severity, title, message)
        VALUES (
            NEW.id,
            'STOCK_CRITICAL',
            'WARNING',
            'Stock Crítico: ' || NEW.name,
            'El producto ' || NEW.name || ' (SKU: ' || NEW.sku || ') alcanzó su nivel mínimo (' || NEW.stock_current || ' de ' || NEW.stock_min || ' unidades permitidas).'
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER trg_generate_stock_alerts
AFTER INSERT OR UPDATE OF stock_current ON products
FOR EACH ROW
EXECUTE FUNCTION fn_generate_stock_alerts();
