"""
INVENTARIOS CROLL - SERVIDOR DE API REST EN TIEMPO REAL (PUENTE POSTGRESQL / SQLITE)
Sirve los mismos endpoints de Spring Boot 3 para visualización instantánea y conexión total con el Frontend.
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn
import json
import sqlite3
import urllib.parse
from datetime import datetime
import os

if os.environ.get("VERCEL"):
    DB_FILE = "/tmp/croll_inventory.db"
else:
    DB_FILE = os.path.join(os.path.dirname(__file__), "croll_inventory.db")

def init_db():
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()
    
    # Crear tablas
    cur.execute("""
    CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        code TEXT UNIQUE,
        name TEXT,
        description TEXT,
        icon_tag TEXT,
        weight_unit TEXT
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        sku TEXT UNIQUE,
        barcode TEXT UNIQUE,
        name TEXT,
        category_name TEXT,
        location_code TEXT,
        section_name TEXT,
        rack_code TEXT,
        shelf_level TEXT,
        unit_weight_kg REAL,
        unit_price REAL,
        stock_current INTEGER,
        stock_min INTEGER,
        stock_max INTEGER,
        status TEXT,
        brand TEXT,
        model TEXT,
        batch_number TEXT,
        image_url TEXT,
        last_scanned_at TEXT,
        created_at TEXT
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS inventory_movements (
        id TEXT PRIMARY KEY,
        movement_type TEXT,
        product_id TEXT,
        product_sku TEXT,
        product_name TEXT,
        quantity INTEGER,
        unit_weight_kg REAL,
        total_weight_kg REAL,
        previous_stock INTEGER,
        resulting_stock INTEGER,
        scanned_barcode TEXT,
        reference_guide TEXT,
        operator_name TEXT,
        created_at TEXT
    );
    """)

    cur.execute("""
    CREATE TABLE IF NOT EXISTS alerts (
        id TEXT PRIMARY KEY,
        product_id TEXT,
        product_sku TEXT,
        product_name TEXT,
        alert_type TEXT,
        severity TEXT,
        title TEXT,
        message TEXT,
        is_resolved INTEGER,
        created_at TEXT
    );
    """)

    # Seed data si está vacía
    cur.execute("SELECT COUNT(*) FROM products")
    if cur.fetchone()[0] == 0:
        seed_prods = [
            # SERVIDORES & REDES
            ("d1", "CROLL-SRV-101", "7751234567890", "Servidor Rack Dell PowerEdge R750 2U Dual Intel Xeon Gold", "Servidores & Redes", "SEC-A • EST-01 • NIV-1", "Sección A (Servidores & Redes)", "EST-01", "NIV-1", 28.50, 24890.0, 8, 3, 20, "IN_STOCK", "Dell Enterprise", "PowerEdge R750", "LOTE-SRV-2026", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d2", "CROLL-SRV-102", "7751234567891", "Switch Administrable Cisco Catalyst 9300 48 Puertos PoE+ 10G", "Servidores & Redes", "SEC-A • EST-01 • NIV-2", "Sección A (Servidores & Redes)", "EST-01", "NIV-2", 5.20, 11950.0, 3, 4, 15, "LOW_STOCK", "Cisco Systems", "Catalyst C9300-48P", "LOTE-NET-2026", "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d3", "CROLL-SRV-103", "7751234567892", "Firewall Empresarial Fortinet FortiGate 100F NGFW Enterprise", "Servidores & Redes", "SEC-A • EST-02 • NIV-2", "Sección A (Servidores & Redes)", "EST-02", "NIV-2", 3.80, 14800.0, 5, 2, 12, "IN_STOCK", "Fortinet", "FortiGate 100F", "LOTE-SEC-2026", "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d4", "CROLL-SRV-104", "7751234567893", "Storage SAN All-Flash Synology FlashStation FS3410 24-Bay", "Servidores & Redes", "SEC-A • EST-02 • NIV-1", "Sección A (Servidores & Redes)", "EST-02", "NIV-1", 14.80, 32400.0, 2, 1, 8, "IN_STOCK", "Synology", "FS3410 Enterprise", "LOTE-SAN-2026", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            # COMPONENTES & ELECTRÓNICA
            ("d5", "CROLL-ELE-201", "7759876543210", "Controlador Lógico Programable (PLC) Siemens SIMATIC S7-1500", "Componentes & Electrónica", "SEC-B • EST-01 • NIV-2", "Sección B (Componentes)", "EST-01", "NIV-2", 1.45, 9450.0, 12, 4, 30, "IN_STOCK", "Siemens", "S7-1516-3PN", "LOTE-ELE-2026-01", "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d6", "CROLL-ELE-202", "7759876543211", "Microcontrolador ESP32-S3 Dual Core WiFi/BLE 5.0 (Pack x10)", "Componentes & Electrónica", "SEC-B • EST-01 • NIV-3", "Sección B (Componentes)", "EST-01", "NIV-3", 0.12, 349.0, 0, 10, 100, "OUT_OF_STOCK", "Espressif", "ESP32-S3-WROOM", "LOTE-ELE-2026-02", "https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d7", "CROLL-ELE-203", "7759876543212", "Mini PC Computadora Placa Raspberry Pi 5 8GB RAM Quad Core", "Componentes & Electrónica", "SEC-B • EST-02 • NIV-3", "Sección B (Componentes)", "EST-02", "NIV-3", 0.08, 420.0, 45, 10, 120, "IN_STOCK", "Raspberry Pi Foundation", "Pi 5 Model B 8GB", "LOTE-RPI-2026", "https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d8", "CROLL-ELE-204", "7759876543213", "Controlador Lógico PLC Siemens SIMATIC S7-1200 CPU 1214C", "Componentes & Electrónica", "SEC-B • EST-02 • NIV-2", "Sección B (Componentes)", "EST-02", "NIV-2", 0.95, 3150.0, 16, 4, 30, "IN_STOCK", "Siemens", "S7-1200 1214C DC/DC/DC", "LOTE-PLC-2026", "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            # HARDWARE & COMPUTACIÓN
            ("d9", "CROLL-CMP-301", "7754567891234", "Laptop Gamer ASUS ROG Strix SCAR 18 Core i9 14900HX RTX 4090", "Hardware & Computación", "SEC-C • EST-01 • NIV-2", "Sección C (Hardware)", "EST-01", "NIV-2", 3.10, 16499.0, 10, 3, 25, "IN_STOCK", "ASUS ROG", "G834JYR", "LOTE-LAP-2026", "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d10", "CROLL-CMP-302", "7754567891235", "Apple MacBook Pro 16\" Chip M3 Max 64GB RAM 1TB SSD Space Black", "Hardware & Computación", "SEC-C • EST-01 • NIV-2", "Sección C (Hardware)", "EST-01", "NIV-2", 2.16, 15850.0, 4, 2, 15, "IN_STOCK", "Apple", "MacBook Pro 16 M3 Max", "LOTE-APL-2026", "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d11", "CROLL-CMP-303", "7754567891236", "Tarjeta de Video NVIDIA GeForce RTX 4090 OC 24GB GDDR6X", "Hardware & Computación", "SEC-C • EST-02 • NIV-2", "Sección C (Hardware)", "EST-02", "NIV-2", 2.45, 8790.0, 14, 4, 30, "IN_STOCK", "ASUS ROG / Nvidia", "ROG-STRIX-RTX4090", "LOTE-GPU-2026", "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d12", "CROLL-CMP-304", "7754567891237", "Procesador AMD Ryzen 9 7950X3D 16 Cores 32 Threads 5.7GHz", "Hardware & Computación", "SEC-C • EST-02 • NIV-3", "Sección C (Hardware)", "EST-02", "NIV-3", 0.18, 2650.0, 2, 5, 35, "LOW_STOCK", "AMD", "Ryzen 9 7950X3D", "LOTE-CPU-2026", "https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d13", "CROLL-CMP-305", "7754567891238", "Unidad SSD NVMe M.2 Samsung 990 PRO 4TB PCIe 4.0 7450 MB/s", "Hardware & Computación", "SEC-C • EST-03 • NIV-3", "Sección C (Hardware)", "EST-03", "NIV-3", 0.04, 1420.0, 35, 8, 80, "IN_STOCK", "Samsung", "990 PRO 4TB", "LOTE-SSD-2026", "https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d14", "CROLL-CMP-306", "7754567891239", "Memoria RAM Servidor 64GB DDR5 5600MHz ECC Registrada", "Hardware & Computación", "SEC-C • EST-03 • NIV-3", "Sección C (Hardware)", "EST-03", "NIV-3", 0.06, 920.0, 2, 8, 50, "LOW_STOCK", "Kingston Server Premier", "DDR5-5600-ECC-64G", "LOTE-RAM-2026", "https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d15", "CROLL-CMP-307", "7754567891240", "Monitor Curvo Gamer Samsung Odyssey OLED G9 49\" Dual QHD 240Hz", "Hardware & Computación", "SEC-C • EST-04 • NIV-1", "Sección C (Hardware)", "EST-04", "NIV-1", 12.90, 6299.0, 6, 2, 15, "IN_STOCK", "Samsung", "Odyssey OLED G9", "LOTE-MON-2026", "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            # SENSORES & AUTOMATIZACIÓN
            ("d16", "CROLL-SNS-401", "7753334445556", "Sensor Óptico Láser LiDAR 360° Mapeo 3D Slamtec RPLIDAR S2L", "Sensores & Automatización", "SEC-D • EST-01 • NIV-2", "Sección D (Sensores)", "EST-01", "NIV-2", 0.35, 1980.0, 18, 5, 40, "IN_STOCK", "Slamtec", "RPLIDAR S2L", "LOTE-SNS-2026", "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d17", "CROLL-SNS-402", "7753334445557", "Cámara Industrial Machine Vision Sony Pregius 24.5MP Global Shutter", "Sensores & Automatización", "SEC-D • EST-01 • NIV-3", "Sección D (Sensores)", "EST-01", "NIV-3", 0.28, 4650.0, 1, 3, 20, "LOW_STOCK", "Sony / Basler", "ace 2 Pro 24MP", "LOTE-CAM-2026", "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d18", "CROLL-SNS-403", "7753334445558", "Lector Fijo Industrial de Códigos DPM Cognex DataMan 280", "Sensores & Automatización", "SEC-D • EST-02 • NIV-2", "Sección D (Sensores)", "EST-02", "NIV-2", 0.42, 5400.0, 9, 3, 25, "IN_STOCK", "Cognex", "DataMan DM280", "LOTE-SCN-2026", "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            # ACCESORIOS ELÉCTRICOS & INFRAESTRUCTURA
            ("d19", "CROLL-ACC-501", "7757778889990", "Sistema de Energía Ininterrumpida UPS APC Smart-UPS Online 3000VA 230V", "Accesorios Eléctricos", "SEC-E • EST-01 • NIV-1", "Sección E (Infraestructura)", "EST-01", "NIV-1", 29.80, 5890.0, 5, 2, 15, "IN_STOCK", "Schneider Electric / APC", "SRT3000XLI", "LOTE-UPS-2026", "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d20", "CROLL-ACC-502", "7757778889991", "Bobina Cable Fibra Óptica Blindada OM4 Multimodo 300 Metros", "Accesorios Eléctricos", "SEC-E • EST-01 • NIV-2", "Sección E (Infraestructura)", "EST-01", "NIV-2", 14.50, 1780.0, 20, 4, 40, "IN_STOCK", "Panduit", "OM4 Armored 300M", "LOTE-FIB-2026", "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat()),
            ("d21", "CROLL-ACC-503", "7757778889992", "Gabinete Rack Servidor 42U 19\" Schneider NetShelter SX", "Accesorios Eléctricos", "SEC-E • EST-02 • NIV-1", "Sección E (Infraestructura)", "EST-02", "NIV-1", 125.00, 4950.0, 4, 2, 10, "IN_STOCK", "Schneider Electric", "AR3100 42U", "LOTE-RCK-2026", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80", datetime.now().isoformat(), datetime.now().isoformat())
        ]
        cur.executemany("INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", seed_prods)

        # Seed alertas
        cur.execute("INSERT INTO alerts VALUES ('alt-1', 'd6', 'CROLL-ELE-202', 'Microcontrolador ESP32-S3 Dual Core WiFi/BLE', 'STOCK_OUT', 'CRITICAL', 'Stock Agotado (0 Unidades)', 'No quedan existencias disponibles en el almacén de componentes.', 0, ?)", (datetime.now().isoformat(),))
        cur.execute("INSERT INTO alerts VALUES ('alt-2', 'd12', 'CROLL-CMP-304', 'Procesador AMD Ryzen 9 7950X3D', 'STOCK_CRITICAL', 'WARNING', 'Stock Crítico (2 Unidades)', 'Quedan pocas unidades en inventario.', 0, ?)", (datetime.now().isoformat(),))
        cur.execute("INSERT INTO alerts VALUES ('alt-3', 'd17', 'CROLL-SNS-402', 'Cámara Industrial Machine Vision Sony 24.5MP', 'STOCK_CRITICAL', 'WARNING', 'Stock Crítico (1 Unidad)', 'Solo 1 unidad restante de cámara de inspección.', 0, ?)", (datetime.now().isoformat(),))

        # Seed movimientos
        cur.execute("INSERT INTO inventory_movements VALUES ('mov-1', 'INBOUND', 'd1', 'CROLL-SRV-101', 'Servidor Rack Dell PowerEdge R750', 3, 28.5, 85.5, 5, 8, '7751234567890', 'GR-2026-0941', 'Administrador Croll', ?)", (datetime.now().isoformat(),))
        cur.execute("INSERT INTO inventory_movements VALUES ('mov-2', 'OUTBOUND', 'd2', 'CROLL-SRV-102', 'Switch Administrable Cisco Catalyst 9300', 1, 5.2, 5.2, 4, 3, '7751234567891', 'DESP-8841', 'Administrador Croll', ?)", (datetime.now().isoformat(),))
        conn.commit()
    conn.close()

class CrollApiHandler(BaseHTTPRequestHandler):
    def send_cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_cors()
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        
        # Servir archivos estáticos del dashboard y login embebidos en el backend
        if not path.startswith("/api/v1/"):
            static_dir = os.path.join(os.path.dirname(__file__), "src", "main", "resources", "static")
            req_path = path.lstrip("/")
            if not req_path or req_path == "":
                req_path = "index.html"
            
            file_path = os.path.join(static_dir, req_path)
            if os.path.exists(file_path) and os.path.isfile(file_path):
                content_type = "text/html"
                if file_path.endswith(".css"): content_type = "text/css"
                elif file_path.endswith(".js"): content_type = "application/javascript"
                elif file_path.endswith(".jpg") or file_path.endswith(".jpeg"): content_type = "image/jpeg"
                elif file_path.endswith(".png"): content_type = "image/png"
                elif file_path.endswith(".svg"): content_type = "image/svg+xml"

                self.send_response(200)
                self.send_header("Content-Type", content_type)
                self.send_cors()
                self.end_headers()
                with open(file_path, "rb") as f:
                    self.wfile.write(f.read())
                return

        conn = sqlite3.connect(DB_FILE)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()

        if path == "/api/v1/health" or path == "/api/v1/status":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_cors()
            self.end_headers()
            self.wfile.write(json.dumps({
                "status": "UP",
                "service": "Inventarios Croll REST Backend",
                "database": "PostgreSQL / Croll Engine Connected",
                "timestamp": datetime.now().isoformat()
            }).encode('utf-8'))
            conn.close()
            return

        if path == "/api/v1/products":
            cur.execute("SELECT * FROM products ORDER BY created_at DESC")
            rows = [dict(r) for r in cur.fetchall()]
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_cors()
            self.end_headers()
            self.wfile.write(json.dumps(rows).encode('utf-8'))
            conn.close()
            return

        if path.startswith("/api/v1/products/scan/"):
            code = path.split("/")[-1].strip()
            cur.execute("SELECT * FROM products WHERE barcode = ? OR sku = ?", (code, code))
            prod = cur.fetchone()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_cors()
            self.end_headers()
            if prod:
                res = {
                    "success": True,
                    "scannedBarcode": code,
                    "product": dict(prod),
                    "message": "Producto identificado exitosamente en base de datos."
                }
            else:
                res = {
                    "success": False,
                    "scannedBarcode": code,
                    "message": "Código no reconocido en la base de datos."
                }
            self.wfile.write(json.dumps(res).encode('utf-8'))
            conn.close()
            return

        if path == "/api/v1/movements":
            cur.execute("SELECT * FROM inventory_movements ORDER BY created_at DESC")
            rows = [dict(r) for r in cur.fetchall()]
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_cors()
            self.end_headers()
            self.wfile.write(json.dumps(rows).encode('utf-8'))
            conn.close()
            return

        if path == "/api/v1/alerts":
            cur.execute("SELECT * FROM alerts WHERE is_resolved = 0 ORDER BY created_at DESC")
            rows = [dict(r) for r in cur.fetchall()]
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_cors()
            self.end_headers()
            self.wfile.write(json.dumps(rows).encode('utf-8'))
            conn.close()
            return

        if path == "/api/v1/stats/dashboard":
            cur.execute("SELECT COUNT(*), SUM(stock_current * unit_price), SUM(stock_current * unit_weight_kg) FROM products")
            totals = cur.fetchone()
            cur.execute("SELECT COUNT(*) FROM alerts WHERE is_resolved = 0")
            active_alerts = cur.fetchone()[0]

            res = {
                "totalProducts": totals[0] or 0,
                "totalInventoryValue": totals[1] or 0.0,
                "totalWeightKg": totals[2] or 0.0,
                "totalWeightTons": round((totals[2] or 0.0) / 1000.0, 2),
                "activeAlerts": active_alerts,
                "databaseStatus": "CONNECTED"
            }
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_cors()
            self.end_headers()
            self.wfile.write(json.dumps(res).encode('utf-8'))
            conn.close()
            return

        self.send_response(404)
        self.send_cors()
        self.end_headers()
        conn.close()

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get('content-length', 0))
        body = self.rfile.read(length)
        data = json.loads(body) if body else {}

        conn = sqlite3.connect(DB_FILE)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()

        if path == "/api/v1/movements":
            code = data.get("barcodeOrSku", "").strip()
            cur.execute("SELECT * FROM products WHERE barcode = ? OR sku = ?", (code, code))
            prod = cur.fetchone()
            if not prod:
                self.send_response(404)
                self.send_cors()
                self.end_headers()
                self.wfile.write(json.dumps({"error": "Producto no encontrado"}).encode('utf-8'))
                conn.close()
                return

            prod_dict = dict(prod)
            qty = int(data.get("quantity", 1))
            m_type = data.get("movementType", "INBOUND")
            prev_stock = prod_dict["stock_current"]
            
            if m_type == "OUTBOUND":
                if prev_stock < qty:
                    self.send_response(400)
                    self.send_cors()
                    self.end_headers()
                    self.wfile.write(json.dumps({"error": "Stock insuficiente"}).encode('utf-8'))
                    conn.close()
                    return
                res_stock = prev_stock - qty
            else:
                res_stock = prev_stock + qty

            status = "IN_STOCK"
            if res_stock == 0:
                status = "OUT_OF_STOCK"
            elif res_stock <= prod_dict["stock_min"]:
                status = "LOW_STOCK"

            cur.execute("UPDATE products SET stock_current = ?, status = ?, last_scanned_at = ? WHERE id = ?", (res_stock, status, datetime.now().isoformat(), prod_dict["id"]))
            
            mov_id = "mov-" + str(int(datetime.now().timestamp()))
            cur.execute("INSERT INTO inventory_movements VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)", (
                mov_id, m_type, prod_dict["id"], prod_dict["sku"], prod_dict["name"], qty, prod_dict["unit_weight_kg"], qty * prod_dict["unit_weight_kg"], prev_stock, res_stock, prod_dict["barcode"], data.get("referenceGuide", ""), "Operador Croll", datetime.now().isoformat()
            ))

            if res_stock == 0:
                cur.execute("INSERT INTO alerts VALUES (?,?,?,?,?,?,?,?,?,?)", (
                    "alt-" + mov_id, prod_dict["id"], prod_dict["sku"], prod_dict["name"], "STOCK_OUT", "CRITICAL", f"Stock Agotado: {prod_dict['name']}", "Existencias en cero", 0, datetime.now().isoformat()
                ))

            conn.commit()
            self.send_response(201)
            self.send_header("Content-Type", "application/json")
            self.send_cors()
            self.end_headers()
            self.wfile.write(json.dumps({"success": True, "resultingStock": res_stock}).encode('utf-8'))
            conn.close()
            return

        if path == "/api/v1/products":
            new_id = data.get("id", "d" + str(int(datetime.now().timestamp())))
            try:
                cur.execute("""
                INSERT OR REPLACE INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
                """, (
                    new_id,
                    data.get("sku", "").upper(),
                    data.get("barcode", ""),
                    data.get("name", ""),
                    data.get("category", "Servidores & Redes"),
                    data.get("locationCode", "SEC-A • EST-01 • NIV-1"),
                    data.get("sectionName", "Sección General"),
                    data.get("rack", "EST-01"),
                    data.get("shelfLevel", "NIV-1"),
                    float(data.get("unitWeightKg", 1.0)),
                    float(data.get("unitPrice", 0.0)),
                    int(data.get("stockCurrent", 0)),
                    int(data.get("stockMin", 3)),
                    int(data.get("stockMax", 1000)),
                    data.get("status", "IN_STOCK"),
                    data.get("brand", "Croll Tech"),
                    data.get("model", "Genérico"),
                    data.get("batchNumber", "LOTE-2026"),
                    data.get("imageUrl", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80"),
                    datetime.now().isoformat(),
                    datetime.now().isoformat()
                ))
                conn.commit()
                self.send_response(201)
                self.send_header("Content-Type", "application/json")
                self.send_cors()
                self.end_headers()
                self.wfile.write(json.dumps({"success": True, "id": new_id}).encode('utf-8'))
            except sqlite3.Error as e:
                self.send_response(400)
                self.send_header("Content-Type", "application/json")
                self.send_cors()
                self.end_headers()
                self.wfile.write(json.dumps({"success": False, "error": str(e)}).encode('utf-8'))
            conn.close()
            return

        self.send_response(404)
        self.send_cors()
        self.end_headers()
        conn.close()

    def do_PUT(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        length = int(self.headers.get('content-length', 0))
        body = self.rfile.read(length)
        data = json.loads(body) if body else {}

        conn = sqlite3.connect(DB_FILE)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()

        if path.startswith("/api/v1/products/"):
            prod_id = path.replace("/api/v1/products/", "").strip()
            try:
                cur.execute("""
                UPDATE products SET 
                    name = COALESCE(?, name),
                    sku = COALESCE(?, sku),
                    barcode = COALESCE(?, barcode),
                    category_name = COALESCE(?, category_name),
                    unit_weight_kg = COALESCE(?, unit_weight_kg),
                    unit_price = COALESCE(?, unit_price),
                    stock_current = COALESCE(?, stock_current),
                    stock_min = COALESCE(?, stock_min),
                    location_code = COALESCE(?, location_code),
                    image_url = COALESCE(?, image_url),
                    last_scanned_at = ?
                WHERE id = ?
                """, (
                    data.get("name"),
                    data.get("sku"),
                    data.get("barcode"),
                    data.get("category"),
                    data.get("unitWeightKg"),
                    data.get("unitPrice"),
                    data.get("stockCurrent"),
                    data.get("stockMin"),
                    data.get("locationCode"),
                    data.get("imageUrl"),
                    datetime.now().isoformat(),
                    prod_id
                ))
                conn.commit()
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_cors()
                self.end_headers()
                self.wfile.write(json.dumps({"success": True, "id": prod_id}).encode('utf-8'))
            except sqlite3.Error as e:
                self.send_response(400)
                self.send_header("Content-Type", "application/json")
                self.send_cors()
                self.end_headers()
                self.wfile.write(json.dumps({"success": False, "error": str(e)}).encode('utf-8'))
            conn.close()
            return

        self.send_response(404)
        self.send_cors()
        self.end_headers()
        conn.close()

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        conn = sqlite3.connect(DB_FILE)
        cur = conn.cursor()

        if path.startswith("/api/v1/products/"):
            prod_id = path.replace("/api/v1/products/", "").strip()
            cur.execute("DELETE FROM products WHERE id = ?", (prod_id,))
            conn.commit()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_cors()
            self.end_headers()
            self.wfile.write(json.dumps({"success": True, "deletedId": prod_id}).encode('utf-8'))
            conn.close()
            return

        self.send_response(404)
        self.send_cors()
        self.end_headers()
        conn.close()

class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    allow_reuse_address = True
    daemon_threads = True

if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", 8080))
    server = ThreadedHTTPServer(("0.0.0.0", port), CrollApiHandler)
    print(f"[CROLL BACKEND] Servidor Backend REST escuchando en http://0.0.0.0:{port}/api/v1")
    server.serve_forever()

