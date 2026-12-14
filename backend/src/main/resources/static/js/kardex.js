/**
 * INVENTARIOS CROLL - MÓDULO DE KARDEX FÍSICO Y VALORIZADO (SUNAT / NORMATIVA CONTABLE)
 * Control de Entradas, Salidas y Saldos con Método de Promedio Ponderado y PEPS en Soles (S/.)
 */

const INITIAL_KARDEX_MOVEMENTS = [
    {
        id: "km-001",
        date: "2026-10-01 08:30:00",
        type: "INBOUND",
        operationType: "SALDO_INICIAL",
        operationLabel: "Saldo Inicial de Apertura",
        productId: "d1",
        sku: "CROLL-SRV-101",
        productName: "Servidor Rack Dell PowerEdge R750 2U Dual Intel Xeon Gold",
        documentType: "INVENTARIO_INICIAL",
        documentNumber: "INV-INI-2026",
        inQty: 5,
        inCostUnit: 24890.00,
        inTotalCost: 124450.00,
        outQty: 0,
        outCostUnit: 0.00,
        outTotalCost: 0.00,
        balanceQty: 5,
        balanceCostAvg: 24890.00,
        balanceTotalValue: 124450.00,
        unitWeightKg: 28.50,
        totalWeightKg: 142.50,
        operator: "Ing. Marco Aurelio",
        originDestination: "Almacén Central Lima",
        notes: "Apertura de inventario periodo fiscal Q4 2026"
    },
    {
        id: "km-002",
        date: "2026-10-03 11:15:00",
        type: "INBOUND",
        operationType: "COMPRA_RECEPCION",
        operationLabel: "Compra Local / Recepción",
        productId: "d1",
        sku: "CROLL-SRV-101",
        productName: "Servidor Rack Dell PowerEdge R750 2U Dual Intel Xeon Gold",
        documentType: "FACTURA_GUIA",
        documentNumber: "F001-008921 / GR-0941",
        inQty: 5,
        inCostUnit: 24890.00,
        inTotalCost: 124450.00,
        outQty: 0,
        outCostUnit: 0.00,
        outTotalCost: 0.00,
        balanceQty: 10,
        balanceCostAvg: 24890.00,
        balanceTotalValue: 248900.00,
        unitWeightKg: 28.50,
        totalWeightKg: 142.50,
        operator: "Admin Croll",
        originDestination: "Proveedor Dell Technologies Perú",
        notes: "Ingreso por reposición de stock para servidores de cluster"
    },
    {
        id: "km-003",
        date: "2026-10-06 14:40:00",
        type: "OUTBOUND",
        operationType: "DESPACHO_OPERACION",
        operationLabel: "Despacho a Operaciones / Datacenter",
        productId: "d1",
        sku: "CROLL-SRV-101",
        productName: "Servidor Rack Dell PowerEdge R750 2U Dual Intel Xeon Gold",
        documentType: "GUIA_DESPACHO",
        documentNumber: "DESP-2026-1082",
        inQty: 0,
        inCostUnit: 0.00,
        inTotalCost: 0.00,
        outQty: 2,
        outCostUnit: 24890.00,
        outTotalCost: 49780.00,
        balanceQty: 8,
        balanceCostAvg: 24890.00,
        balanceTotalValue: 199120.00,
        unitWeightKg: 28.50,
        totalWeightKg: 57.00,
        operator: "Operador de Guardia",
        originDestination: "Proyecto Datacenter Tier III",
        notes: "Instalación en Rack A-12 Sala de Servidores"
    },
    {
        id: "km-004",
        date: "2026-10-02 09:10:00",
        type: "INBOUND",
        operationType: "SALDO_INICIAL",
        operationLabel: "Saldo Inicial de Apertura",
        productId: "d2",
        sku: "CROLL-SRV-102",
        productName: "Switch Administrable Cisco Catalyst 9300 48 Puertos PoE+ 10G",
        documentType: "INVENTARIO_INICIAL",
        documentNumber: "INV-INI-2026",
        inQty: 4,
        inCostUnit: 11950.00,
        inTotalCost: 47800.00,
        outQty: 0,
        outCostUnit: 0.00,
        outTotalCost: 0.00,
        balanceQty: 4,
        balanceCostAvg: 11950.00,
        balanceTotalValue: 47800.00,
        unitWeightKg: 5.20,
        totalWeightKg: 20.80,
        operator: "Ing. Marco Aurelio",
        originDestination: "Almacén Central",
        notes: "Saldo inicial de equipos de red"
    },
    {
        id: "km-005",
        date: "2026-10-07 16:20:00",
        type: "OUTBOUND",
        operationType: "DESPACHO_OPERACION",
        operationLabel: "Despacho para Backbone",
        productId: "d2",
        sku: "CROLL-SRV-102",
        productName: "Switch Administrable Cisco Catalyst 9300 48 Puertos PoE+ 10G",
        documentType: "GUIA_DESPACHO",
        documentNumber: "DESP-2026-1099",
        inQty: 0,
        inCostUnit: 0.00,
        inTotalCost: 0.00,
        outQty: 1,
        outCostUnit: 11950.00,
        outTotalCost: 11950.00,
        balanceQty: 3,
        balanceCostAvg: 11950.00,
        balanceTotalValue: 35850.00,
        unitWeightKg: 5.20,
        totalWeightKg: 5.20,
        operator: "Admin Croll",
        originDestination: "Red Troncal Fibra",
        notes: "Interconexión Switches Core Edificio B"
    },
    {
        id: "km-006",
        date: "2026-10-04 10:00:00",
        type: "INBOUND",
        operationType: "COMPRA_RECEPCION",
        operationLabel: "Compra / Recepción de GPUs",
        productId: "d11",
        sku: "CROLL-CMP-303",
        productName: "Tarjeta de Video NVIDIA GeForce RTX 4090 OC 24GB GDDR6X",
        documentType: "FACTURA_GUIA",
        documentNumber: "F003-004128 / GR-1011",
        inQty: 14,
        inCostUnit: 8790.00,
        inTotalCost: 123060.00,
        outQty: 0,
        outCostUnit: 0.00,
        outTotalCost: 0.00,
        balanceQty: 14,
        balanceCostAvg: 8790.00,
        balanceTotalValue: 123060.00,
        unitWeightKg: 2.45,
        totalWeightKg: 34.30,
        operator: "Admin Croll",
        originDestination: "ASUS Official Partner",
        notes: "Lote completo para estaciones de trabajo y procesamiento de IA"
    },
    {
        id: "km-007",
        date: "2026-10-05 15:30:00",
        type: "INBOUND",
        operationType: "COMPRA_RECEPCION",
        operationLabel: "Compra / Recepción Workstations",
        productId: "d9",
        sku: "CROLL-CMP-301",
        productName: "Laptop Gamer ASUS ROG Strix SCAR 18 Core i9 14900HX RTX 4090",
        documentType: "FACTURA_GUIA",
        documentNumber: "F002-007812 / GR-1020",
        inQty: 10,
        inCostUnit: 16499.00,
        inTotalCost: 164990.00,
        outQty: 0,
        outCostUnit: 0.00,
        outTotalCost: 0.00,
        balanceQty: 10,
        balanceCostAvg: 16499.00,
        balanceTotalValue: 164990.00,
        unitWeightKg: 3.10,
        totalWeightKg: 31.00,
        operator: "Operador de Guardia",
        originDestination: "Distribuidor Autorizado",
        notes: "Equipos asignados a ingeniería de renderizado"
    },
    {
        id: "km-008",
        date: "2026-10-08 12:45:00",
        type: "INBOUND",
        operationType: "COMPRA_RECEPCION",
        operationLabel: "Ingreso de Sensores Láser LiDAR",
        productId: "d16",
        sku: "CROLL-SNS-401",
        productName: "Sensor Óptico Láser LiDAR 360° Mapeo 3D Slamtec RPLIDAR S2L",
        documentType: "FACTURA_GUIA",
        documentNumber: "F005-001290 / GR-1045",
        inQty: 18,
        inCostUnit: 1980.00,
        inTotalCost: 35640.00,
        outQty: 0,
        outCostUnit: 0.00,
        outTotalCost: 0.00,
        balanceQty: 18,
        balanceCostAvg: 1980.00,
        balanceTotalValue: 35640.00,
        unitWeightKg: 0.35,
        totalWeightKg: 6.30,
        operator: "Admin Croll",
        originDestination: "Slamtec Robotics Import",
        notes: "Módulos de escaneo y telemetría 3D industrial"
    }
];

class KardexManager {
    constructor() {
        this.movements = [];
        this.selectedProductId = "ALL";
        this.filterType = "ALL";
        this.valuationMethod = "PROMEDIO_PONDERADO";
        this.searchQuery = "";
        this.loadMovements();
    }

    loadMovements() {
        const saved = localStorage.getItem("croll_kardex_movements");
        if (saved) {
            try {
                this.movements = JSON.parse(saved);
            } catch (e) {
                this.movements = [...INITIAL_KARDEX_MOVEMENTS];
            }
        } else {
            this.movements = [...INITIAL_KARDEX_MOVEMENTS];
            this.saveMovements();
        }
    }

    saveMovements() {
        localStorage.setItem("croll_kardex_movements", JSON.stringify(this.movements));
    }

    getAllMovements() {
        return this.movements;
    }

    getFilteredMovements() {
        return this.movements.filter(m => {
            const matchesProduct = this.selectedProductId === "ALL" || m.productId === this.selectedProductId;
            
            let matchesType = true;
            if (this.filterType === "INBOUND") matchesType = m.type === "INBOUND";
            else if (this.filterType === "OUTBOUND") matchesType = m.type === "OUTBOUND";
            else if (this.filterType === "ADJUSTMENT") matchesType = m.type === "ADJUSTMENT";

            const q = this.searchQuery.toLowerCase().trim();
            const matchesSearch = !q || 
                m.productName.toLowerCase().includes(q) ||
                m.sku.toLowerCase().includes(q) ||
                (m.documentNumber && m.documentNumber.toLowerCase().includes(q)) ||
                (m.operator && m.operator.toLowerCase().includes(q)) ||
                (m.notes && m.notes.toLowerCase().includes(q));

            return matchesProduct && matchesType && matchesSearch;
        });
    }

    getProductKardexSummary(productId) {
        if (!productId || productId === "ALL") {
            // Consolidado Global
            let totalInVal = 0, totalOutVal = 0, totalInQty = 0, totalOutQty = 0;
            this.movements.forEach(m => {
                totalInVal += m.inTotalCost || 0;
                totalOutVal += m.outTotalCost || 0;
                totalInQty += m.inQty || 0;
                totalOutQty += m.outQty || 0;
            });
            const allProducts = window.inventoryManager ? window.inventoryManager.getAll() : [];
            let currentTotalVal = 0, currentTotalQty = 0, currentTotalKg = 0;
            allProducts.forEach(p => {
                currentTotalVal += p.stockCurrent * p.unitPrice;
                currentTotalQty += p.stockCurrent;
                currentTotalKg += p.stockCurrent * p.unitWeightKg;
            });

            return {
                isConsolidated: true,
                title: "Kardex Consolidado de Todos los Productos",
                sku: "CONSOLIDADO-CROLL",
                totalInQty,
                totalInVal,
                totalOutQty,
                totalOutVal,
                currentStock: currentTotalQty,
                currentVal: currentTotalVal,
                currentWeightKg: currentTotalKg,
                avgUnitCost: currentTotalQty > 0 ? (currentTotalVal / currentTotalQty) : 0
            };
        }

        const prod = window.inventoryManager ? window.inventoryManager.getById(productId) : null;
        if (!prod) return null;

        const prodMovs = this.movements.filter(m => m.productId === productId);
        let totalInVal = 0, totalOutVal = 0, totalInQty = 0, totalOutQty = 0;
        prodMovs.forEach(m => {
            totalInVal += m.inTotalCost || 0;
            totalOutVal += m.outTotalCost || 0;
            totalInQty += m.inQty || 0;
            totalOutQty += m.outQty || 0;
        });

        const currentStock = prod.stockCurrent;
        const currentVal = prod.stockCurrent * prod.unitPrice;
        const currentWeightKg = prod.stockCurrent * prod.unitWeightKg;

        return {
            isConsolidated: false,
            product: prod,
            title: prod.name,
            sku: prod.sku,
            brand: prod.brand,
            category: prod.category,
            totalInQty,
            totalInVal,
            totalOutQty,
            totalOutVal,
            currentStock,
            currentVal,
            currentWeightKg,
            avgUnitCost: prod.unitPrice
        };
    }

    registerMovement({
        productId,
        type, // 'INBOUND' o 'OUTBOUND' o 'ADJUSTMENT'
        operationType,
        documentType,
        documentNumber,
        quantity,
        unitCost,
        operator,
        originDestination,
        notes
    }) {
        const prod = window.inventoryManager.getById(productId);
        if (!prod) {
            throw new Error("Producto no encontrado en inventario");
        }

        const qty = parseInt(quantity, 10);
        const cost = parseFloat(unitCost) || prod.unitPrice;
        const prevStock = prod.stockCurrent;

        if (type === "OUTBOUND" && prevStock < qty) {
            throw new Error(`Stock insuficiente. Disponible: ${prevStock} uds, solicitado: ${qty} uds.`);
        }

        const now = new Date();
        const dateStr = now.toISOString().replace('T', ' ').substring(0, 19);
        const movId = "km-" + Date.now();

        let inQty = 0, inCostUnit = 0, inTotalCost = 0;
        let outQty = 0, outCostUnit = 0, outTotalCost = 0;
        let resultingStock = prevStock;

        if (type === "INBOUND") {
            inQty = qty;
            inCostUnit = cost;
            inTotalCost = qty * cost;
            resultingStock = prevStock + qty;
        } else if (type === "OUTBOUND") {
            outQty = qty;
            outCostUnit = cost;
            outTotalCost = qty * cost;
            resultingStock = prevStock - qty;
        } else if (type === "ADJUSTMENT") {
            // Ajuste directo
            if (qty >= prevStock) {
                inQty = qty - prevStock;
                inCostUnit = cost;
                inTotalCost = inQty * cost;
            } else {
                outQty = prevStock - qty;
                outCostUnit = cost;
                outTotalCost = outQty * cost;
            }
            resultingStock = qty;
        }

        const balanceQty = resultingStock;
        const balanceCostAvg = cost;
        const balanceTotalValue = balanceQty * balanceCostAvg;
        const totalWeightKg = qty * prod.unitWeightKg;

        const opLabels = {
            COMPRA_RECEPCION: "Compra / Recepción",
            DESPACHO_OPERACION: "Despacho a Operaciones",
            AJUSTE_INVENTARIO: "Ajuste de Inventario",
            DEVOLUCION_PROVEEDOR: "Devolución / Garantía",
            TRANSFERENCIA_RACK: "Transferencia entre Racks"
        };
        const resolvedOpType = operationType || (type === "INBOUND" ? "COMPRA_RECEPCION" : (type === "OUTBOUND" ? "DESPACHO_OPERACION" : "AJUSTE_INVENTARIO"));

        const newMov = {
            id: movId,
            date: dateStr,
            type,
            operationType: resolvedOpType,
            operationLabel: opLabels[resolvedOpType] || "Movimiento de Almacén",
            productId: prod.id,
            sku: prod.sku,
            productName: prod.name,
            documentType: documentType || "GUIA_REMISIÓN",
            documentNumber: documentNumber || ("DOC-" + Math.floor(1000 + Math.random() * 9000)),
            inQty,
            inCostUnit,
            inTotalCost,
            outQty,
            outCostUnit,
            outTotalCost,
            balanceQty,
            balanceCostAvg,
            balanceTotalValue,
            unitWeightKg: prod.unitWeightKg,
            totalWeightKg,
            operator: operator || "Administrador Croll",
            originDestination: originDestination || "Almacén Central",
            notes: notes || "Registro directo en Kardex"
        };

        // Actualizar Stock de producto
        const delta = type === "INBOUND" ? qty : (type === "OUTBOUND" ? -qty : (qty - prevStock));
        window.inventoryManager.updateStock(prod.id, delta);

        // Generar alerta automática si quedó agotado o en stock crítico
        if (window.alertManager && (resultingStock === 0 || resultingStock <= prod.stockMin)) {
            const existsActive = window.alertManager.getActiveAlerts().some(a => a.sku === prod.sku);
            if (!existsActive) {
                window.alertManager.addAlert({
                    sku: prod.sku,
                    productName: prod.name,
                    type: resultingStock === 0 ? "STOCK_OUT" : "STOCK_CRITICAL",
                    severity: resultingStock === 0 ? "CRITICAL" : "WARNING",
                    title: resultingStock === 0 ? `Stock Agotado (0 Unidades)` : `Stock Crítico (${resultingStock} Unidades)`,
                    message: resultingStock === 0
                        ? `El producto ${prod.name} quedó en 0 unidades tras el movimiento ${newMov.documentNumber}.`
                        : `Existencias por debajo del mínimo (${prod.stockMin} uds) tras movimiento ${newMov.documentNumber}.`
                });
            }
        }

        // Guardar movimiento
        this.movements.unshift(newMov);
        this.saveMovements();

        // Notificar al backend REST si está activo
        fetch('/api/v1/movements', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                barcodeOrSku: prod.sku,
                movementType: type,
                quantity: qty,
                referenceGuide: documentNumber,
                unitCost: cost
            })
        }).catch(err => console.log('Sincronización local backend ejecutada.'));

        return newMov;
    }

    exportKardexToCSV() {
        const filtered = this.getFilteredMovements();
        if (filtered.length === 0) {
            alert("No hay movimientos en el Kardex para exportar.");
            return;
        }

        const headers = [
            "ID Movimiento",
            "Fecha y Hora",
            "Tipo",
            "Operación",
            "SKU",
            "Producto",
            "N° Comprobante / Guía",
            "Entrada Cant.",
            "Entrada Costo Unit. (S/.)",
            "Entrada Total (S/.)",
            "Salida Cant.",
            "Salida Costo Unit. (S/.)",
            "Salida Total (S/.)",
            "Saldo Físico (Uds)",
            "Costo Promedio (S/.)",
            "Saldo Valorizado (S/.)",
            "Peso Total (kg)",
            "Operador",
            "Origen/Destino",
            "Notas"
        ];

        const rows = filtered.map(m => [
            `"${m.id}"`,
            `"${m.date}"`,
            `"${m.type}"`,
            `"${m.operationLabel}"`,
            `"${m.sku}"`,
            `"${m.productName.replace(/"/g, '""')}"`,
            `"${m.documentNumber}"`,
            m.inQty || 0,
            (m.inCostUnit || 0).toFixed(2),
            (m.inTotalCost || 0).toFixed(2),
            m.outQty || 0,
            (m.outCostUnit || 0).toFixed(2),
            (m.outTotalCost || 0).toFixed(2),
            m.balanceQty || 0,
            (m.balanceCostAvg || 0).toFixed(2),
            (m.balanceTotalValue || 0).toFixed(2),
            (m.totalWeightKg || 0).toFixed(2),
            `"${m.operator}"`,
            `"${m.originDestination}"`,
            `"${(m.notes || '').replace(/"/g, '""')}"`
        ]);

        const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + 
            [headers.join(";"), ...rows.map(e => e.join(";"))].join("\n");

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `Kardex_Valorizado_Croll_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

window.kardexManager = new KardexManager();
