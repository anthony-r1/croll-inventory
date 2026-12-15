/**
 * INVENTARIOS CROLL - CATÁLOGO DE TECNOLOGÍA CON UBICACIÓN EN ALMACÉN (SECCIÓN, ESTANTE Y NIVEL)
 * Sistema Oficial de Gestión de Hardware, Servidores, Sensores y Conectividad
 */

const WAREHOUSE_ZONES = [
    { code: "SEC-A", name: "Sección A (Servidores, Redes & Alta Densidad)", racks: ["EST-01", "EST-02", "EST-03", "EST-04"] },
    { code: "SEC-B", name: "Sección B (Componentes, Microcontroladores & IoT)", racks: ["EST-01", "EST-02", "EST-03", "EST-04"] },
    { code: "SEC-C", name: "Sección C (Hardware Premium, GPUs & Workstations)", racks: ["EST-01", "EST-02", "EST-03", "EST-04"] },
    { code: "SEC-D", name: "Sección D (Sensores Ópticos, Robótica & Visión)", racks: ["EST-01", "EST-02", "EST-03", "EST-04"] },
    { code: "SEC-E", name: "Sección E (Infraestructura Eléctrica, Racks & Conectividad)", racks: ["EST-01", "EST-02", "EST-03", "EST-04"] }
];

const WAREHOUSE_LEVELS = [
    { code: "NIV-1", name: "Nivel 1 (Piso / Carga Pesada & Base)", maxKg: 2000 },
    { code: "NIV-2", name: "Nivel 2 (Medio / Acceso Rápido & Ergonómico)", maxKg: 1000 },
    { code: "NIV-3", name: "Nivel 3 (Superior / Gavetas & Componentes Ligeros)", maxKg: 500 },
    { code: "NIV-4", name: "Nivel 4 (Altillo / Stock de Reserva)", maxKg: 300 }
];

const INITIAL_CATALOG = [
    // 1. SERVIDORES & EQUIPOS DE RED
    {
        id: "d1",
        sku: "CROLL-SRV-101",
        barcode: "7751234567890",
        name: "Servidor Rack Dell PowerEdge R750 2U Dual Intel Xeon Gold",
        category: "Servidores & Redes",
        categoryCode: "CAT-SERV",
        locationCode: "SEC-A • EST-01 • NIV-1",
        section: "SEC-A",
        sectionName: "Sección A (Servidores & Redes)",
        rack: "EST-01",
        shelfLevel: "NIV-1",
        unitWeightKg: 28.50,
        unitPrice: 24890.00,
        stockCurrent: 8,
        stockMin: 3,
        stockMax: 20,
        status: "IN_STOCK",
        brand: "Dell Enterprise",
        model: "PowerEdge R750",
        batchNumber: "LOTE-SRV-2026",
        imageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d2",
        sku: "CROLL-SRV-102",
        barcode: "7751234567891",
        name: "Switch Administrable Cisco Catalyst 9300 48 Puertos PoE+ 10G",
        category: "Servidores & Redes",
        categoryCode: "CAT-SERV",
        locationCode: "SEC-A • EST-01 • NIV-2",
        section: "SEC-A",
        sectionName: "Sección A (Servidores & Redes)",
        rack: "EST-01",
        shelfLevel: "NIV-2",
        unitWeightKg: 5.20,
        unitPrice: 11950.00,
        stockCurrent: 3,
        stockMin: 4,
        stockMax: 15,
        status: "LOW_STOCK",
        brand: "Cisco Systems",
        model: "Catalyst C9300-48P",
        batchNumber: "LOTE-NET-2026",
        imageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d3",
        sku: "CROLL-SRV-103",
        barcode: "7751234567892",
        name: "Firewall Empresarial Fortinet FortiGate 100F NGFW Enterprise",
        category: "Servidores & Redes",
        categoryCode: "CAT-SERV",
        locationCode: "SEC-A • EST-02 • NIV-2",
        section: "SEC-A",
        sectionName: "Sección A (Servidores & Redes)",
        rack: "EST-02",
        shelfLevel: "NIV-2",
        unitWeightKg: 3.80,
        unitPrice: 14800.00,
        stockCurrent: 5,
        stockMin: 2,
        stockMax: 12,
        status: "IN_STOCK",
        brand: "Fortinet",
        model: "FortiGate 100F",
        batchNumber: "LOTE-SEC-2026",
        imageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d4",
        sku: "CROLL-SRV-104",
        barcode: "7751234567893",
        name: "Storage SAN All-Flash Synology FlashStation FS3410 24-Bay",
        category: "Servidores & Redes",
        categoryCode: "CAT-SERV",
        locationCode: "SEC-A • EST-02 • NIV-1",
        section: "SEC-A",
        sectionName: "Sección A (Servidores & Redes)",
        rack: "EST-02",
        shelfLevel: "NIV-1",
        unitWeightKg: 14.80,
        unitPrice: 32400.00,
        stockCurrent: 2,
        stockMin: 1,
        stockMax: 8,
        status: "IN_STOCK",
        brand: "Synology",
        model: "FS3410 Enterprise",
        batchNumber: "LOTE-SAN-2026",
        imageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80"
    },

    // 2. COMPONENTES & ELECTRÓNICA INDUSTRIAL
    {
        id: "d5",
        sku: "CROLL-ELE-201",
        barcode: "7759876543210",
        name: "Controlador Lógico Programable (PLC) Siemens SIMATIC S7-1500",
        category: "Componentes & Electrónica",
        categoryCode: "CAT-ELEC",
        locationCode: "SEC-B • EST-01 • NIV-2",
        section: "SEC-B",
        sectionName: "Sección B (Componentes & Microelectrónica)",
        rack: "EST-01",
        shelfLevel: "NIV-2",
        unitWeightKg: 1.45,
        unitPrice: 9450.00,
        stockCurrent: 12,
        stockMin: 4,
        stockMax: 30,
        status: "IN_STOCK",
        brand: "Siemens",
        model: "S7-1516-3PN",
        batchNumber: "LOTE-ELE-2026-01",
        imageUrl: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d6",
        sku: "CROLL-ELE-202",
        barcode: "7759876543211",
        name: "Microcontrolador ESP32-S3 Dual Core WiFi/BLE 5.0 (Pack x10)",
        category: "Componentes & Electrónica",
        categoryCode: "CAT-ELEC",
        locationCode: "SEC-B • EST-01 • NIV-3",
        section: "SEC-B",
        sectionName: "Sección B (Componentes & Microelectrónica)",
        rack: "EST-01",
        shelfLevel: "NIV-3",
        unitWeightKg: 0.12,
        unitPrice: 349.00,
        stockCurrent: 0,
        stockMin: 10,
        stockMax: 100,
        status: "OUT_OF_STOCK",
        brand: "Espressif",
        model: "ESP32-S3-WROOM",
        batchNumber: "LOTE-ELE-2026-02",
        imageUrl: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d7",
        sku: "CROLL-ELE-203",
        barcode: "7759876543212",
        name: "Mini PC Computadora Placa Raspberry Pi 5 8GB RAM Quad Core 2.4GHz",
        category: "Componentes & Electrónica",
        categoryCode: "CAT-ELEC",
        locationCode: "SEC-B • EST-02 • NIV-3",
        section: "SEC-B",
        sectionName: "Sección B (Componentes & Microelectrónica)",
        rack: "EST-02",
        shelfLevel: "NIV-3",
        unitWeightKg: 0.08,
        unitPrice: 420.00,
        stockCurrent: 45,
        stockMin: 10,
        stockMax: 120,
        status: "IN_STOCK",
        brand: "Raspberry Pi Foundation",
        model: "Pi 5 Model B 8GB",
        batchNumber: "LOTE-RPI-2026",
        imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d8",
        sku: "CROLL-ELE-204",
        barcode: "7759876543213",
        name: "Controlador Lógico PLC Siemens SIMATIC S7-1200 CPU 1214C",
        category: "Componentes & Electrónica",
        categoryCode: "CAT-ELEC",
        locationCode: "SEC-B • EST-02 • NIV-2",
        section: "SEC-B",
        sectionName: "Sección B (Componentes & Microelectrónica)",
        rack: "EST-02",
        shelfLevel: "NIV-2",
        unitWeightKg: 0.95,
        unitPrice: 3150.00,
        stockCurrent: 16,
        stockMin: 4,
        stockMax: 30,
        status: "IN_STOCK",
        brand: "Siemens",
        model: "S7-1200 1214C DC/DC/DC",
        batchNumber: "LOTE-PLC-2026",
        imageUrl: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80"
    },

    // 3. HARDWARE & COMPUTACIÓN DE ALTO RENDIMIENTO
    {
        id: "d9",
        sku: "CROLL-CMP-301",
        barcode: "7754567891234",
        name: "Laptop Gamer ASUS ROG Strix SCAR 18 Core i9 14900HX RTX 4090",
        category: "Hardware & Computación",
        categoryCode: "CAT-COMP",
        locationCode: "SEC-C • EST-01 • NIV-2",
        section: "SEC-C",
        sectionName: "Sección C (Hardware & Computación)",
        rack: "EST-01",
        shelfLevel: "NIV-2",
        unitWeightKg: 3.10,
        unitPrice: 16499.00,
        stockCurrent: 10,
        stockMin: 3,
        stockMax: 25,
        status: "IN_STOCK",
        brand: "ASUS ROG",
        model: "G834JYR",
        batchNumber: "LOTE-LAP-2026",
        imageUrl: "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d10",
        sku: "CROLL-CMP-302",
        barcode: "7754567891235",
        name: "Apple MacBook Pro 16\" Chip M3 Max 64GB RAM 1TB SSD Space Black",
        category: "Hardware & Computación",
        categoryCode: "CAT-COMP",
        locationCode: "SEC-C • EST-01 • NIV-2",
        section: "SEC-C",
        sectionName: "Sección C (Hardware & Computación)",
        rack: "EST-01",
        shelfLevel: "NIV-2",
        unitWeightKg: 2.16,
        unitPrice: 15850.00,
        stockCurrent: 4,
        stockMin: 2,
        stockMax: 15,
        status: "IN_STOCK",
        brand: "Apple",
        model: "MacBook Pro 16 M3 Max",
        batchNumber: "LOTE-APL-2026",
        imageUrl: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d11",
        sku: "CROLL-CMP-303",
        barcode: "7754567891236",
        name: "Tarjeta de Video NVIDIA GeForce RTX 4090 OC 24GB GDDR6X",
        category: "Hardware & Computación",
        categoryCode: "CAT-COMP",
        locationCode: "SEC-C • EST-02 • NIV-2",
        section: "SEC-C",
        sectionName: "Sección C (Hardware & Computación)",
        rack: "EST-02",
        shelfLevel: "NIV-2",
        unitWeightKg: 2.45,
        unitPrice: 8790.00,
        stockCurrent: 14,
        stockMin: 4,
        stockMax: 30,
        status: "IN_STOCK",
        brand: "ASUS ROG / Nvidia",
        model: "ROG Strix RTX4090-O24G",
        batchNumber: "LOTE-GPU-2026",
        imageUrl: "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d12",
        sku: "CROLL-CMP-304",
        barcode: "7754567891237",
        name: "Procesador AMD Ryzen 9 7950X3D 16 Cores 32 Threads 5.7GHz",
        category: "Hardware & Computación",
        categoryCode: "CAT-COMP",
        locationCode: "SEC-C • EST-02 • NIV-3",
        section: "SEC-C",
        sectionName: "Sección C (Hardware & Computación)",
        rack: "EST-02",
        shelfLevel: "NIV-3",
        unitWeightKg: 0.18,
        unitPrice: 2650.00,
        stockCurrent: 2,
        stockMin: 5,
        stockMax: 35,
        status: "LOW_STOCK",
        brand: "AMD",
        model: "Ryzen 9 7950X3D",
        batchNumber: "LOTE-CPU-2026",
        imageUrl: "https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d13",
        sku: "CROLL-CMP-305",
        barcode: "7754567891238",
        name: "Unidad SSD NVMe M.2 Samsung 990 PRO 4TB PCIe 4.0 7450 MB/s",
        category: "Hardware & Computación",
        categoryCode: "CAT-COMP",
        locationCode: "SEC-C • EST-03 • NIV-3",
        section: "SEC-C",
        sectionName: "Sección C (Hardware & Computación)",
        rack: "EST-03",
        shelfLevel: "NIV-3",
        unitWeightKg: 0.04,
        unitPrice: 1420.00,
        stockCurrent: 35,
        stockMin: 8,
        stockMax: 80,
        status: "IN_STOCK",
        brand: "Samsung",
        model: "990 PRO 4TB",
        batchNumber: "LOTE-SSD-2026",
        imageUrl: "https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d14",
        sku: "CROLL-CMP-306",
        barcode: "7754567891239",
        name: "Memoria RAM Servidor 64GB DDR5 5600MHz ECC Registrada",
        category: "Hardware & Computación",
        categoryCode: "CAT-COMP",
        locationCode: "SEC-C • EST-03 • NIV-3",
        section: "SEC-C",
        sectionName: "Sección C (Hardware & Computación)",
        rack: "EST-03",
        shelfLevel: "NIV-3",
        unitWeightKg: 0.06,
        unitPrice: 920.00,
        stockCurrent: 2,
        stockMin: 8,
        stockMax: 50,
        status: "LOW_STOCK",
        brand: "Kingston Server Premier",
        model: "DDR5-5600-ECC-64G",
        batchNumber: "LOTE-RAM-2026",
        imageUrl: "https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d15",
        sku: "CROLL-CMP-307",
        barcode: "7754567891240",
        name: "Monitor Curvo Gamer Samsung Odyssey OLED G9 49\" Dual QHD 240Hz",
        category: "Hardware & Computación",
        categoryCode: "CAT-COMP",
        locationCode: "SEC-C • EST-04 • NIV-1",
        section: "SEC-C",
        sectionName: "Sección C (Hardware & Computación)",
        rack: "EST-04",
        shelfLevel: "NIV-1",
        unitWeightKg: 12.90,
        unitPrice: 6299.00,
        stockCurrent: 6,
        stockMin: 2,
        stockMax: 15,
        status: "IN_STOCK",
        brand: "Samsung",
        model: "Odyssey OLED G9",
        batchNumber: "LOTE-MON-2026",
        imageUrl: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500&auto=format&fit=crop&q=80"
    },

    // 4. SENSORES, VISIÓN MACHINE Y ESCÁNER
    {
        id: "d16",
        sku: "CROLL-SNS-401",
        barcode: "7753334445556",
        name: "Sensor Óptico Láser LiDAR 360° Mapeo 3D Slamtec RPLIDAR S2L",
        category: "Sensores & Automatización",
        categoryCode: "CAT-SENS",
        locationCode: "SEC-D • EST-01 • NIV-2",
        section: "SEC-D",
        sectionName: "Sección D (Sensores & Automatización)",
        rack: "EST-01",
        shelfLevel: "NIV-2",
        unitWeightKg: 0.35,
        unitPrice: 1980.00,
        stockCurrent: 18,
        stockMin: 5,
        stockMax: 40,
        status: "IN_STOCK",
        brand: "Slamtec",
        model: "RPLIDAR S2L",
        batchNumber: "LOTE-SNS-2026",
        imageUrl: "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d17",
        sku: "CROLL-SNS-402",
        barcode: "7753334445557",
        name: "Cámara Industrial Machine Vision Sony Pregius 24.5MP Global Shutter",
        category: "Sensores & Automatización",
        categoryCode: "CAT-SENS",
        locationCode: "SEC-D • EST-01 • NIV-3",
        section: "SEC-D",
        sectionName: "Sección D (Sensores & Automatización)",
        rack: "EST-01",
        shelfLevel: "NIV-3",
        unitWeightKg: 0.28,
        unitPrice: 4650.00,
        stockCurrent: 1,
        stockMin: 3,
        stockMax: 20,
        status: "LOW_STOCK",
        brand: "Sony / Basler",
        model: "ace 2 Pro 24MP",
        batchNumber: "LOTE-CAM-2026",
        imageUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d18",
        sku: "CROLL-SNS-403",
        barcode: "7753334445558",
        name: "Lector Fijo Industrial de Códigos DPM Cognex DataMan 280",
        category: "Sensores & Automatización",
        categoryCode: "CAT-SENS",
        locationCode: "SEC-D • EST-02 • NIV-2",
        section: "SEC-D",
        sectionName: "Sección D (Sensores & Automatización)",
        rack: "EST-02",
        shelfLevel: "NIV-2",
        unitWeightKg: 0.42,
        unitPrice: 5400.00,
        stockCurrent: 9,
        stockMin: 3,
        stockMax: 25,
        status: "IN_STOCK",
        brand: "Cognex",
        model: "DataMan DM280",
        batchNumber: "LOTE-SCN-2026",
        imageUrl: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80"
    },

    // 5. ACCESORIOS ELÉCTRICOS & INFRAESTRUCTURA
    {
        id: "d19",
        sku: "CROLL-ACC-501",
        barcode: "7757778889990",
        name: "Sistema de Energía Ininterrumpida UPS APC Smart-UPS Online 3000VA 230V",
        category: "Accesorios Eléctricos",
        categoryCode: "CAT-ACC",
        locationCode: "SEC-E • EST-01 • NIV-1",
        section: "SEC-E",
        sectionName: "Sección E (Accesorios Eléctricos)",
        rack: "EST-01",
        shelfLevel: "NIV-1",
        unitWeightKg: 29.80,
        unitPrice: 5890.00,
        stockCurrent: 5,
        stockMin: 2,
        stockMax: 15,
        status: "IN_STOCK",
        brand: "Schneider Electric / APC",
        model: "SRT3000XLI",
        batchNumber: "LOTE-UPS-2026",
        imageUrl: "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d20",
        sku: "CROLL-ACC-502",
        barcode: "7757778889991",
        name: "Bobina Cable Fibra Óptica Blindada OM4 Multimodo 300 Metros",
        category: "Accesorios Eléctricos",
        categoryCode: "CAT-ACC",
        locationCode: "SEC-E • EST-01 • NIV-2",
        section: "SEC-E",
        sectionName: "Sección E (Accesorios Eléctricos)",
        rack: "EST-01",
        shelfLevel: "NIV-2",
        unitWeightKg: 14.50,
        unitPrice: 1780.00,
        stockCurrent: 20,
        stockMin: 4,
        stockMax: 40,
        status: "IN_STOCK",
        brand: "Panduit",
        model: "OM4 Armored 300M",
        batchNumber: "LOTE-FIB-2026",
        imageUrl: "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80"
    },
    {
        id: "d21",
        sku: "CROLL-ACC-503",
        barcode: "7757778889992",
        name: "Gabinete Rack Servidor 42U 19\" Schneider NetShelter SX",
        category: "Accesorios Eléctricos",
        categoryCode: "CAT-ACC",
        locationCode: "SEC-E • EST-02 • NIV-1",
        section: "SEC-E",
        sectionName: "Sección E (Accesorios Eléctricos)",
        rack: "EST-02",
        shelfLevel: "NIV-1",
        unitWeightKg: 125.00,
        unitPrice: 4950.00,
        stockCurrent: 4,
        stockMin: 2,
        stockMax: 10,
        status: "IN_STOCK",
        brand: "Schneider Electric",
        model: "AR3100 42U",
        batchNumber: "LOTE-RCK-2026",
        imageUrl: "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80"
    }
];

class InventoryManager {
    constructor() {
        this.products = [];
        this.loadProducts();
    }

    loadProducts() {
        const saved = localStorage.getItem("croll_inventory_products_v2");
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].sku) {
                    this.products = parsed;
                    return;
                }
            } catch (e) {}
        }
        this.products = [...INITIAL_CATALOG];
        this.saveProducts();
    }

    saveProducts() {
        localStorage.setItem("croll_inventory_products_v2", JSON.stringify(this.products));
    }

    getAll() {
        return this.products;
    }

    getById(id) {
        return this.products.find(p => p.id === id);
    }

    getByBarcodeOrSku(code) {
        if (!code) return null;
        const clean = code.trim().toLowerCase();
        return this.products.find(p => 
            p.barcode.toLowerCase() === clean || 
            p.sku.toLowerCase() === clean
        );
    }

    getWarehouseZones() {
        return WAREHOUSE_ZONES;
    }

    getWarehouseLevels() {
        return WAREHOUSE_LEVELS;
    }

    filterProducts({ search = '', category = 'ALL', weightRange = 'ALL', locationSection = 'ALL' }) {
        return this.products.filter(item => {
            const matchesSearch = !search || 
                item.name.toLowerCase().includes(search.toLowerCase()) ||
                item.sku.toLowerCase().includes(search.toLowerCase()) ||
                item.barcode.includes(search) ||
                (item.locationCode && item.locationCode.toLowerCase().includes(search.toLowerCase())) ||
                (item.brand && item.brand.toLowerCase().includes(search.toLowerCase()));

            const matchesCategory = category === 'ALL' || item.categoryCode === category || item.category === category;
            const matchesSection = locationSection === 'ALL' || item.section === locationSection;

            let matchesWeight = true;
            if (weightRange === 'LIGHT') {
                matchesWeight = item.unitWeightKg < 1.0;
            } else if (weightRange === 'MEDIUM') {
                matchesWeight = item.unitWeightKg >= 1.0 && item.unitWeightKg <= 10.0;
            } else if (weightRange === 'HEAVY') {
                matchesWeight = item.unitWeightKg > 10.0;
            }

            return matchesSearch && matchesCategory && matchesSection && matchesWeight;
        });
    }

    addProduct(data) {
        const id = "d" + Date.now();
        const parsedWeight = parseFloat(data.unitWeightKg);
        const unitWeight = Number.isNaN(parsedWeight) ? 1.0 : Math.max(0, parsedWeight);
        const parsedStock = parseInt(data.stockCurrent, 10);
        const stockCurrent = Number.isNaN(parsedStock) ? 0 : Math.max(0, parsedStock);
        const parsedMin = parseInt(data.stockMin, 10);
        const stockMin = Number.isNaN(parsedMin) ? 3 : Math.max(0, parsedMin);

        let status = "IN_STOCK";
        if (stockCurrent === 0) status = "OUT_OF_STOCK";
        else if (stockCurrent <= stockMin) status = "LOW_STOCK";

        const section = data.section || "SEC-A";
        const rack = data.rack || "EST-01";
        const shelfLevel = data.shelfLevel || "NIV-1";
        const locationCode = `${section} • ${rack} • ${shelfLevel}`;

        const zoneObj = WAREHOUSE_ZONES.find(z => z.code === section);
        const sectionName = zoneObj ? zoneObj.name : "Sección General";

        const category = data.category || "Servidores & Redes";
        const catMap = {
            "Servidores & Redes": "CAT-SERV",
            "Componentes & Electrónica": "CAT-ELEC",
            "Hardware & Computación": "CAT-COMP",
            "Sensores & Automatización": "CAT-SENS",
            "Accesorios Eléctricos": "CAT-ACC"
        };
        const categoryCode = data.categoryCode || catMap[category] || "CAT-SERV";
        const parsedPrice = parseFloat(data.unitPrice);

        const newProd = {
            id,
            sku: (data.sku || "").trim().toUpperCase(),
            barcode: (data.barcode || "").trim(),
            name: (data.name || "").trim(),
            category,
            categoryCode,
            locationCode,
            section,
            sectionName,
            rack,
            shelfLevel,
            unitWeightKg: unitWeight,
            unitPrice: Number.isNaN(parsedPrice) ? 0.0 : Math.max(0, parsedPrice),
            stockCurrent,
            stockMin,
            stockMax: parseInt(data.stockMax, 10) || Math.max(20, stockCurrent * 2),
            status,
            brand: data.brand || "Tecnología Croll",
            model: data.model || "Genérica",
            batchNumber: data.batchNumber || "LOTE-2026",
            imageUrl: (data.imageUrl && data.imageUrl.trim()) || "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80"
        };

        this.products.unshift(newProd);
        this.saveProducts();

        // Enviar a la API REST del backend con token seguro
        if (window.crollFetch) {
            window.crollFetch('/api/v1/products', {
                method: 'POST',
                body: JSON.stringify(newProd)
            }).catch(() => {});
        }

        return newProd;
    }

    updateProduct(id, data) {
        const prod = this.getById(id);
        if (!prod) return null;

        if (data.name) prod.name = data.name;
        if (data.sku) prod.sku = data.sku.toUpperCase();
        if (data.barcode) prod.barcode = data.barcode;
        if (data.category) {
            prod.category = data.category;
            const catMap = {
                "Servidores & Redes": "CAT-SERV",
                "Componentes & Electrónica": "CAT-ELEC",
                "Hardware & Computación": "CAT-COMP",
                "Sensores & Automatización": "CAT-SENS",
                "Accesorios Eléctricos": "CAT-ACC"
            };
            prod.categoryCode = catMap[data.category] || "CAT-SERV";
        }
        if (data.section && data.rack && data.shelfLevel) {
            prod.section = data.section;
            prod.rack = data.rack;
            prod.shelfLevel = data.shelfLevel;
            prod.locationCode = `${data.section} • ${data.rack} • ${data.shelfLevel}`;
        }
        if (data.unitWeightKg !== undefined) prod.unitWeightKg = parseFloat(data.unitWeightKg) || prod.unitWeightKg;
        if (data.unitPrice !== undefined) prod.unitPrice = parseFloat(data.unitPrice) || prod.unitPrice;
        if (data.stockCurrent !== undefined) {
            prod.stockCurrent = parseInt(data.stockCurrent) || 0;
            if (prod.stockCurrent === 0) prod.status = "OUT_OF_STOCK";
            else if (prod.stockCurrent <= prod.stockMin) prod.status = "LOW_STOCK";
            else prod.status = "IN_STOCK";
        }
        if (data.stockMin !== undefined) prod.stockMin = parseInt(data.stockMin) || prod.stockMin;
        if (data.imageUrl) prod.imageUrl = data.imageUrl;

        this.saveProducts();

        if (window.crollFetch) {
            window.crollFetch(`/api/v1/products/${encodeURIComponent(id)}`, {
                method: 'PUT',
                body: JSON.stringify(prod)
            }).catch(() => {});
        }

        return prod;
    }

    deleteProduct(id) {
        const idx = this.products.findIndex(p => p.id === id);
        if (idx === -1) return false;

        const deleted = this.products.splice(idx, 1)[0];
        this.saveProducts();

        if (window.crollFetch) {
            window.crollFetch(`/api/v1/products/${encodeURIComponent(id)}`, {
                method: 'DELETE'
            }).catch(() => {});
        }

        return deleted;
    }

    updateStock(idOrBarcode, quantityChange) {
        let prod = this.getById(idOrBarcode) || this.getByBarcodeOrSku(idOrBarcode);
        if (!prod) return null;

        const prevStock = prod.stockCurrent;
        prod.stockCurrent = Math.max(0, prod.stockCurrent + quantityChange);

        if (prod.stockCurrent === 0) {
            prod.status = "OUT_OF_STOCK";
        } else if (prod.stockCurrent <= prod.stockMin) {
            prod.status = "LOW_STOCK";
        } else {
            prod.status = "IN_STOCK";
        }

        this.saveProducts();
        return { product: prod, previousStock: prevStock, resultingStock: prod.stockCurrent };
    }
}

window.inventoryManager = new InventoryManager();

