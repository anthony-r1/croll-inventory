"""
INVENTARIOS CROLL S.A. - SERVIDOR DE API REST ENDURECIDO (v1.2.0)
Seguridad OWASP: Autenticación PBKDF2-HMAC-SHA256, Tokens firmados HMAC-SHA256,
RBAC por roles, Anti-Brute-Force, Anti-XSS, Anti-SQLi, Anti-Path-Traversal y Cabeceras CSP.
"""

from http.server import HTTPServer, BaseHTTPRequestHandler
from socketserver import ThreadingMixIn
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import time
import urllib.parse
from datetime import datetime

if os.environ.get("VERCEL"):
    DB_FILE = "/tmp/croll_inventory.db"
else:
    DB_FILE = os.path.join(os.path.dirname(__file__), "croll_inventory.db")

TOKEN_SECRET = os.environ.get("CROLL_JWT_SECRET", "croll-prod-hmac-2026-rash-peru-fiei-unap-key").encode("utf-8")
TOKEN_TTL_SECONDS = 8 * 3600  # 8 horas
MAX_BODY_BYTES = 65536  # 64 KB límite anti-DoS

# Rate limiter en memoria para protección anti fuerza bruta (máx 5 intentos / 5 min)
_FAILED_LOGINS = {}
MAX_LOGIN_ATTEMPTS = 5
LOCKOUT_WINDOW_SEC = 300

ALLOWED_ROLES = {"ADMIN TOTAL", "GESTOR ALMACÉN", "OPERADOR", "AUDITOR"}
ALLOWED_STATUS = {"ACTIVO", "INACTIVO"}
ALLOWED_MOVEMENTS = {"INBOUND", "OUTBOUND", "ADJUSTMENT"}

ALLOWED_ORIGINS = {
    "https://croll-inventory.vercel.app",
    "https://croll-inventory.onrender.com",
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
}


def hash_password(password: str, salt_hex: str = None):
    if not salt_hex:
        salt_hex = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), bytes.fromhex(salt_hex), 120_000)
    return dk.hex(), salt_hex


def verify_password(password: str, stored_hash: str, salt_hex: str) -> bool:
    if not password or not stored_hash or not salt_hex:
        return False
    dk, _ = hash_password(password, salt_hex)
    return hmac.compare_digest(dk, stored_hash)


def _b64u_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64u_decode(text: str) -> bytes:
    pad = "=" * (-len(text) % 4)
    return base64.urlsafe_b64decode(text + pad)


def create_token(user_dict: dict) -> str:
    header = _b64u_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload_obj = {
        "sub": user_dict["id"],
        "username": user_dict["username"],
        "name": user_dict["name"],
        "role": user_dict["role"],
        "iat": int(time.time()),
        "exp": int(time.time()) + TOKEN_TTL_SECONDS,
    }
    payload = _b64u_encode(json.dumps(payload_obj, separators=(",", ":")).encode("utf-8"))
    signing_input = f"{header}.{payload}".encode("ascii")
    sig = _b64u_encode(hmac.new(TOKEN_SECRET, signing_input, hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}"


def verify_token(token: str):
    if not token or token.count(".") != 2:
        return None
    try:
        header, payload, sig = token.split(".")
        signing_input = f"{header}.{payload}".encode("ascii")
        expected_sig = _b64u_encode(hmac.new(TOKEN_SECRET, signing_input, hashlib.sha256).digest())
        if not hmac.compare_digest(sig, expected_sig):
            return None
        data = json.loads(_b64u_decode(payload).decode("utf-8"))
        if int(data.get("exp", 0)) < int(time.time()):
            return None
        if data.get("role") not in ALLOWED_ROLES:
            return None
        return data
    except Exception:
        return None


def sanitize_text(val, max_len=200) -> str:
    if val is None:
        return ""
    s = str(val).strip()
    # Bloquear etiquetas HTML/JS para prevenir XSS almacenado
    s = re.sub(r"[<>]", "", s)
    s = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", s)
    return s[:max_len]


def has_xss_payload(val) -> bool:
    if val is None:
        return False
    s = str(val).lower()
    return bool(re.search(r"<\s*script|javascript:|onerror\s*=|onload\s*=|<\s*iframe|<\s*img", s))


def sanitize_image_url(url: str) -> str:
    default_img = "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80"
    if not url:
        return default_img
    u = str(url).strip()
    if u.startswith("https://") and not re.search(r"[\s<>\"']", u) and not u.lower().endswith(".php"):
        return u[:400]
    if u.startswith("assets/") and ".." not in u and re.match(r"^assets/[A-Za-z0-9_.\-/]+\.(jpg|jpeg|png|webp|svg)$", u, re.I):
        return u
    return None


def init_db():
    conn = sqlite3.connect(DB_FILE)
    cur = conn.cursor()

    cur.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'ACTIVO',
        password_hash TEXT NOT NULL,
        salt TEXT NOT NULL,
        created_at TEXT NOT NULL
    );
    """)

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
        unit_weight_kg REAL CHECK(unit_weight_kg >= 0),
        unit_price REAL CHECK(unit_price >= 0),
        stock_current INTEGER CHECK(stock_current >= 0),
        stock_min INTEGER CHECK(stock_min >= 0),
        stock_max INTEGER CHECK(stock_max >= 0),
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
        quantity INTEGER CHECK(quantity > 0),
        unit_weight_kg REAL,
        total_weight_kg REAL,
        previous_stock INTEGER,
        resulting_stock INTEGER CHECK(resulting_stock >= 0),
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

    # Seed usuarios con hashing PBKDF2-HMAC-SHA256 (sin contraseñas en texto plano)
    cur.execute("SELECT COUNT(*) FROM users")
    if cur.fetchone()[0] == 0:
        admin_pwd = os.environ.get("CROLL_ADMIN_PASSWORD", "admin123")
        jefe_pwd = os.environ.get("CROLL_JEFE_PASSWORD", "CrollAlmacen2026!")
        oper_pwd = os.environ.get("CROLL_OPER_PASSWORD", "CrollScan2026!")
        audit_pwd = os.environ.get("CROLL_AUDIT_PASSWORD", "CrollAudit2026!")

        seed_users = [
            ("admin", "Administrador Principal", "ADMIN TOTAL", "ACTIVO", admin_pwd),
            ("jefe_almacen", "Ing. Carlos Mendoza Valdivia", "GESTOR ALMACÉN", "ACTIVO", jefe_pwd),
            ("operador_scan", "Operador de Escáner", "OPERADOR", "ACTIVO", oper_pwd),
            ("auditor_rash", "Rommel A. Pari Vera (Auditoría)", "AUDITOR", "ACTIVO", audit_pwd),
        ]
        now_iso = datetime.now().isoformat()
        for uname, full_name, role, status, pwd in seed_users:
            pw_hash, salt = hash_password(pwd)
            cur.execute(
                "INSERT INTO users (username, name, role, status, password_hash, salt, created_at) VALUES (?,?,?,?,?,?,?)",
                (uname, full_name, role, status, pw_hash, salt, now_iso),
            )

    # Seed productos si está vacía
    cur.execute("SELECT COUNT(*) FROM products")
    if cur.fetchone()[0] == 0:
        now_iso = datetime.now().isoformat()
        seed_prods = [
            ("d1", "CROLL-SRV-101", "7751234567890", "Servidor Rack Dell PowerEdge R750 2U Dual Intel Xeon Gold", "Servidores & Redes", "SEC-A • EST-01 • NIV-1", "Sección A (Servidores & Redes)", "EST-01", "NIV-1", 28.50, 24890.0, 8, 3, 20, "IN_STOCK", "Dell Enterprise", "PowerEdge R750", "LOTE-SRV-2026", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d2", "CROLL-SRV-102", "7751234567891", "Switch Administrable Cisco Catalyst 9300 48 Puertos PoE+ 10G", "Servidores & Redes", "SEC-A • EST-01 • NIV-2", "Sección A (Servidores & Redes)", "EST-01", "NIV-2", 5.20, 11950.0, 3, 4, 15, "LOW_STOCK", "Cisco Systems", "Catalyst C9300-48P", "LOTE-NET-2026", "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d3", "CROLL-SRV-103", "7751234567892", "Firewall Empresarial Fortinet FortiGate 100F NGFW Enterprise", "Servidores & Redes", "SEC-A • EST-02 • NIV-2", "Sección A (Servidores & Redes)", "EST-02", "NIV-2", 3.80, 14800.0, 5, 2, 12, "IN_STOCK", "Fortinet", "FortiGate 100F", "LOTE-SEC-2026", "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d4", "CROLL-SRV-104", "7751234567893", "Storage SAN All-Flash Synology FlashStation FS3410 24-Bay", "Servidores & Redes", "SEC-A • EST-02 • NIV-1", "Sección A (Servidores & Redes)", "EST-02", "NIV-1", 14.80, 32400.0, 2, 1, 8, "IN_STOCK", "Synology", "FS3410 Enterprise", "LOTE-SAN-2026", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d5", "CROLL-ELE-201", "7759876543210", "Controlador Lógico Programable (PLC) Siemens SIMATIC S7-1500", "Componentes & Electrónica", "SEC-B • EST-01 • NIV-2", "Sección B (Componentes)", "EST-01", "NIV-2", 1.45, 9450.0, 12, 4, 30, "IN_STOCK", "Siemens", "S7-1516-3PN", "LOTE-ELE-2026-01", "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d6", "CROLL-ELE-202", "7759876543211", "Microcontrolador ESP32-S3 Dual Core WiFi/BLE 5.0 (Pack x10)", "Componentes & Electrónica", "SEC-B • EST-01 • NIV-3", "Sección B (Componentes)", "EST-01", "NIV-3", 0.12, 349.0, 0, 10, 100, "OUT_OF_STOCK", "Espressif", "ESP32-S3-WROOM", "LOTE-ELE-2026-02", "https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d7", "CROLL-ELE-203", "7759876543212", "Mini PC Computadora Placa Raspberry Pi 5 8GB RAM Quad Core", "Componentes & Electrónica", "SEC-B • EST-02 • NIV-3", "Sección B (Componentes)", "EST-02", "NIV-3", 0.08, 420.0, 45, 10, 120, "IN_STOCK", "Raspberry Pi Foundation", "Pi 5 Model B 8GB", "LOTE-RPI-2026", "https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d8", "CROLL-ELE-204", "7759876543213", "Controlador Lógico PLC Siemens SIMATIC S7-1200 CPU 1214C", "Componentes & Electrónica", "SEC-B • EST-02 • NIV-2", "Sección B (Componentes)", "EST-02", "NIV-2", 0.95, 3150.0, 16, 4, 30, "IN_STOCK", "Siemens", "S7-1200 1214C DC/DC/DC", "LOTE-PLC-2026", "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d9", "CROLL-CMP-301", "7754567891234", "Laptop Gamer ASUS ROG Strix SCAR 18 Core i9 14900HX RTX 4090", "Hardware & Computación", "SEC-C • EST-01 • NIV-2", "Sección C (Hardware)", "EST-01", "NIV-2", 3.10, 16499.0, 10, 3, 25, "IN_STOCK", "ASUS ROG", "G834JYR", "LOTE-LAP-2026", "https://images.unsplash.com/photo-1603302576837-37561b2e2302?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d10", "CROLL-CMP-302", "7754567891235", "Apple MacBook Pro 16\" Chip M3 Max 64GB RAM 1TB SSD Space Black", "Hardware & Computación", "SEC-C • EST-01 • NIV-2", "Sección C (Hardware)", "EST-01", "NIV-2", 2.16, 15850.0, 4, 2, 15, "IN_STOCK", "Apple", "MacBook Pro 16 M3 Max", "LOTE-APL-2026", "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d11", "CROLL-CMP-303", "7754567891236", "Tarjeta de Video NVIDIA GeForce RTX 4090 OC 24GB GDDR6X", "Hardware & Computación", "SEC-C • EST-02 • NIV-2", "Sección C (Hardware)", "EST-02", "NIV-2", 2.45, 8790.0, 14, 4, 30, "IN_STOCK", "ASUS ROG / Nvidia", "ROG-STRIX-RTX4090", "LOTE-GPU-2026", "https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d12", "CROLL-CMP-304", "7754567891237", "Procesador AMD Ryzen 9 7950X3D 16 Cores 32 Threads 5.7GHz", "Hardware & Computación", "SEC-C • EST-02 • NIV-3", "Sección C (Hardware)", "EST-02", "NIV-3", 0.18, 2650.0, 2, 5, 35, "LOW_STOCK", "AMD", "Ryzen 9 7950X3D", "LOTE-CPU-2026", "https://images.unsplash.com/photo-1555680202-c86f0e12f086?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d13", "CROLL-CMP-305", "7754567891238", "Unidad SSD NVMe M.2 Samsung 990 PRO 4TB PCIe 4.0 7450 MB/s", "Hardware & Computación", "SEC-C • EST-03 • NIV-3", "Sección C (Hardware)", "EST-03", "NIV-3", 0.04, 1420.0, 35, 8, 80, "IN_STOCK", "Samsung", "990 PRO 4TB", "LOTE-SSD-2026", "https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d14", "CROLL-CMP-306", "7754567891239", "Memoria RAM Servidor 64GB DDR5 5600MHz ECC Registrada", "Hardware & Computación", "SEC-C • EST-03 • NIV-3", "Sección C (Hardware)", "EST-03", "NIV-3", 0.06, 920.0, 2, 8, 50, "LOW_STOCK", "Kingston Server Premier", "DDR5-5600-ECC-64G", "LOTE-RAM-2026", "https://images.unsplash.com/photo-1562976540-1502c2145186?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d15", "CROLL-CMP-307", "7754567891240", "Monitor Curvo Gamer Samsung Odyssey OLED G9 49\" Dual QHD 240Hz", "Hardware & Computación", "SEC-C • EST-04 • NIV-1", "Sección C (Hardware)", "EST-04", "NIV-1", 12.90, 6299.0, 6, 2, 15, "IN_STOCK", "Samsung", "Odyssey OLED G9", "LOTE-MON-2026", "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d16", "CROLL-SNS-401", "7753334445556", "Sensor Óptico Láser LiDAR 360° Mapeo 3D Slamtec RPLIDAR S2L", "Sensores & Automatización", "SEC-D • EST-01 • NIV-2", "Sección D (Sensores)", "EST-01", "NIV-2", 0.35, 1980.0, 18, 5, 40, "IN_STOCK", "Slamtec", "RPLIDAR S2L", "LOTE-SNS-2026", "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d17", "CROLL-SNS-402", "7753334445557", "Cámara Industrial Machine Vision Sony Pregius 24.5MP Global Shutter", "Sensores & Automatización", "SEC-D • EST-01 • NIV-3", "Sección D (Sensores)", "EST-01", "NIV-3", 0.28, 4650.0, 1, 3, 20, "LOW_STOCK", "Sony / Basler", "ace 2 Pro 24MP", "LOTE-CAM-2026", "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d18", "CROLL-SNS-403", "7753334445558", "Lector Fijo Industrial de Códigos DPM Cognex DataMan 280", "Sensores & Automatización", "SEC-D • EST-02 • NIV-2", "Sección D (Sensores)", "EST-02", "NIV-2", 0.42, 5400.0, 9, 3, 25, "IN_STOCK", "Cognex", "DataMan DM280", "LOTE-SCN-2026", "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d19", "CROLL-ACC-501", "7757778889990", "Sistema de Energía Ininterrumpida UPS APC Smart-UPS Online 3000VA 230V", "Accesorios Eléctricos", "SEC-E • EST-01 • NIV-1", "Sección E (Infraestructura)", "EST-01", "NIV-1", 29.80, 5890.0, 5, 2, 15, "IN_STOCK", "Schneider Electric / APC", "SRT3000XLI", "LOTE-UPS-2026", "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d20", "CROLL-ACC-502", "7757778889991", "Bobina Cable Fibra Óptica Blindada OM4 Multimodo 300 Metros", "Accesorios Eléctricos", "SEC-E • EST-01 • NIV-2", "Sección E (Infraestructura)", "EST-01", "NIV-2", 14.50, 1780.0, 20, 4, 40, "IN_STOCK", "Panduit", "OM4 Armored 300M", "LOTE-FIB-2026", "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
            ("d21", "CROLL-ACC-503", "7757778889992", "Gabinete Rack Servidor 42U 19\" Schneider NetShelter SX", "Accesorios Eléctricos", "SEC-E • EST-02 • NIV-1", "Sección E (Infraestructura)", "EST-02", "NIV-1", 125.00, 4950.0, 4, 2, 10, "IN_STOCK", "Schneider Electric", "AR3100 42U", "LOTE-RCK-2026", "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80", now_iso, now_iso),
        ]
        cur.executemany("INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)", seed_prods)
        cur.execute("INSERT INTO alerts VALUES ('alt-1', 'd6', 'CROLL-ELE-202', 'Microcontrolador ESP32-S3 Dual Core WiFi/BLE', 'STOCK_OUT', 'CRITICAL', 'Stock Agotado (0 Unidades)', 'No quedan existencias disponibles en el almacén de componentes.', 0, ?)", (now_iso,))
        cur.execute("INSERT INTO alerts VALUES ('alt-2', 'd12', 'CROLL-CMP-304', 'Procesador AMD Ryzen 9 7950X3D', 'STOCK_CRITICAL', 'WARNING', 'Stock Crítico (2 Unidades)', 'Quedan pocas unidades en inventario.', 0, ?)", (now_iso,))
        cur.execute("INSERT INTO alerts VALUES ('alt-3', 'd17', 'CROLL-SNS-402', 'Cámara Industrial Machine Vision Sony 24.5MP', 'STOCK_CRITICAL', 'WARNING', 'Stock Crítico (1 Unidad)', 'Solo 1 unidad restante de cámara de inspección.', 0, ?)", (now_iso,))
        cur.execute("INSERT INTO inventory_movements VALUES ('mov-1', 'INBOUND', 'd1', 'CROLL-SRV-101', 'Servidor Rack Dell PowerEdge R750', 3, 28.5, 85.5, 5, 8, '7751234567890', 'GR-2026-0941', 'Administrador Principal', ?)", (now_iso,))
        cur.execute("INSERT INTO inventory_movements VALUES ('mov-2', 'OUTBOUND', 'd2', 'CROLL-SRV-102', 'Switch Administrable Cisco Catalyst 9300', 1, 5.2, 5.2, 4, 3, '7751234567891', 'DESP-8841', 'Administrador Principal', ?)", (now_iso,))

    conn.commit()
    conn.close()


class CrollApiHandler(BaseHTTPRequestHandler):
    def send_security_headers(self, is_api=False):
        origin = self.headers.get("Origin", "")
        if origin in ALLOWED_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
        self.send_header("Permissions-Policy", "camera=(self), microphone=(), geolocation=()")
        self.send_header(
            "Content-Security-Policy",
            "default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net; "
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "img-src 'self' data: blob: https://images.unsplash.com; "
            "connect-src 'self'; media-src 'self' blob:; frame-ancestors 'none';",
        )
        if is_api:
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")

    def send_json(self, status_code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_security_headers(is_api=True)
        self.end_headers()
        self.wfile.write(body)

    def read_json_body(self):
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            return None, "Content-Length inválido"
        if length < 0 or length > MAX_BODY_BYTES:
            return None, "Tamaño de solicitud excedido"
        if length == 0:
            return {}, None
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
            if not isinstance(data, dict):
                return None, "El cuerpo JSON debe ser un objeto"
            return data, None
        except Exception:
            return None, "JSON malformado"

    def get_auth_user(self):
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer "):
            return None
        token = auth[7:].strip()
        return verify_token(token)

    def require_auth(self, allowed_roles=None):
        user = self.get_auth_user()
        if not user:
            self.send_json(401, {"success": False, "error": "Autenticación requerida. Inicie sesión con credenciales válidas."})
            return None
        if allowed_roles and user.get("role") not in allowed_roles:
            self.send_json(403, {"success": False, "error": "Acceso denegado: permisos insuficientes para su rol (RBAC)."})
            return None
        return user

    def _client_key(self, username=""):
        ip = self.headers.get("X-Forwarded-For", "").split(",")[0].strip() or (self.client_address[0] if self.client_address else "unknown")
        return f"{ip}:{username.lower()}"

    def _is_rate_limited(self, key: str) -> bool:
        now = time.time()
        attempts = [t for t in _FAILED_LOGINS.get(key, []) if now - t < LOCKOUT_WINDOW_SEC]
        _FAILED_LOGINS[key] = attempts
        return len(attempts) >= MAX_LOGIN_ATTEMPTS

    def _record_failed_login(self, key: str):
        now = time.time()
        attempts = [t for t in _FAILED_LOGINS.get(key, []) if now - t < LOCKOUT_WINDOW_SEC]
        attempts.append(now)
        _FAILED_LOGINS[key] = attempts

    def _clear_failed_logins(self, key: str):
        _FAILED_LOGINS.pop(key, None)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_security_headers(is_api=True)
        self.end_headers()

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        raw_path = urllib.parse.unquote(parsed.path)

        # Bloquear rutas sensibles / vectores de escaneo comunes
        lower_path = raw_path.lower()
        blocked_segments = ("/.env", "/.git", "/admin", "/wp-admin", "/phpmyadmin", "..", ".py", ".db", ".sqlite")
        if any(seg in lower_path for seg in blocked_segments):
            self.send_json(403, {"success": False, "error": "Acceso restringido por política de seguridad."})
            return

        # Servir archivos estáticos con protección estricta contra Path Traversal
        if not raw_path.startswith("/api/v1/"):
            static_dir = os.path.realpath(os.path.join(os.path.dirname(__file__), "src", "main", "resources", "static"))
            req_path = raw_path.lstrip("/") or "index.html"
            candidate = os.path.realpath(os.path.join(static_dir, req_path))
            if not (candidate == static_dir or candidate.startswith(static_dir + os.sep)):
                self.send_json(403, {"success": False, "error": "Ruta no permitida."})
                return

            if os.path.exists(candidate) and os.path.isfile(candidate):
                content_type = "application/octet-stream"
                if candidate.endswith(".html"): content_type = "text/html; charset=utf-8"
                elif candidate.endswith(".css"): content_type = "text/css; charset=utf-8"
                elif candidate.endswith(".js"): content_type = "application/javascript; charset=utf-8"
                elif candidate.endswith(".jpg") or candidate.endswith(".jpeg"): content_type = "image/jpeg"
                elif candidate.endswith(".png"): content_type = "image/png"
                elif candidate.endswith(".svg"): content_type = "image/svg+xml"
                elif candidate.endswith(".ico"): content_type = "image/x-icon"

                self.send_response(200)
                self.send_header("Content-Type", content_type)
                self.send_security_headers(is_api=False)
                self.end_headers()
                with open(candidate, "rb") as f:
                    self.wfile.write(f.read())
                return

            self.send_json(404, {"success": False, "error": "Recurso no encontrado."})
            return

        # Endpoints públicos de estado
        if raw_path in ("/api/v1/health", "/api/v1/status"):
            self.send_json(200, {
                "status": "UP",
                "service": "Inventarios Croll REST Backend v1.2.0",
                "security": "OWASP Hardened (PBKDF2-SHA256 + HMAC-JWT + RBAC)",
                "timestamp": datetime.now().isoformat(),
            })
            return

        if raw_path == "/api/v1/auth/me":
            user = self.require_auth()
            if not user:
                return
            self.send_json(200, {
                "success": True,
                "user": {
                    "id": user["sub"],
                    "username": user["username"],
                    "name": user["name"],
                    "role": user["role"],
                },
            })
            return

        # Gestión de usuarios: EXCLUSIVAMENTE ADMIN TOTAL
        if raw_path == "/api/v1/users":
            user = self.require_auth(allowed_roles={"ADMIN TOTAL"})
            if not user:
                return
            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            cur = conn.cursor()
            cur.execute("SELECT id, username, name, role, status, created_at FROM users ORDER BY id ASC")
            rows = [dict(r) for r in cur.fetchall()]
            conn.close()
            self.send_json(200, {"success": True, "users": rows})
            return

        # Todos los demás endpoints de datos requieren autenticación válida
        user = self.require_auth()
        if not user:
            return

        conn = sqlite3.connect(DB_FILE)
        conn.row_factory = sqlite3.Row
        cur = conn.cursor()

        if raw_path == "/api/v1/products":
            cur.execute("SELECT * FROM products ORDER BY created_at DESC")
            rows = [dict(r) for r in cur.fetchall()]
            conn.close()
            self.send_json(200, rows)
            return

        if raw_path.startswith("/api/v1/products/scan/"):
            code = sanitize_text(raw_path.split("/api/v1/products/scan/", 1)[-1], max_len=80)
            if not code:
                conn.close()
                self.send_json(400, {"success": False, "error": "Código vacío."})
                return
            cur.execute("SELECT * FROM products WHERE barcode = ? OR UPPER(sku) = UPPER(?)", (code, code))
            prod = cur.fetchone()
            conn.close()
            if prod:
                self.send_json(200, {
                    "success": True,
                    "scannedBarcode": code,
                    "product": dict(prod),
                    "message": "Producto identificado exitosamente en base de datos.",
                })
            else:
                self.send_json(200, {
                    "success": False,
                    "scannedBarcode": code,
                    "message": "Código no reconocido en la base de datos.",
                })
            return

        if raw_path == "/api/v1/movements":
            cur.execute("SELECT * FROM inventory_movements ORDER BY created_at DESC")
            rows = [dict(r) for r in cur.fetchall()]
            conn.close()
            self.send_json(200, rows)
            return

        if raw_path == "/api/v1/alerts":
            cur.execute("SELECT * FROM alerts WHERE is_resolved = 0 ORDER BY created_at DESC")
            rows = [dict(r) for r in cur.fetchall()]
            conn.close()
            self.send_json(200, rows)
            return

        if raw_path == "/api/v1/stats/dashboard":
            cur.execute("SELECT COUNT(*), SUM(stock_current * unit_price), SUM(stock_current * unit_weight_kg) FROM products")
            totals = cur.fetchone()
            cur.execute("SELECT COUNT(*) FROM alerts WHERE is_resolved = 0")
            active_alerts = cur.fetchone()[0]
            conn.close()
            self.send_json(200, {
                "totalProducts": totals[0] or 0,
                "totalInventoryValue": totals[1] or 0.0,
                "totalWeightKg": totals[2] or 0.0,
                "totalWeightTons": round((totals[2] or 0.0) / 1000.0, 2),
                "activeAlerts": active_alerts,
                "databaseStatus": "CONNECTED",
            })
            return

        conn.close()
        self.send_json(404, {"success": False, "error": "Endpoint no encontrado."})

    def do_POST(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        data, err = self.read_json_body()
        if err:
            self.send_json(400, {"success": False, "error": err})
            return

        # 1. Autenticación con protección anti-fuerza bruta
        if path == "/api/v1/auth/login":
            username = sanitize_text(data.get("username", ""), max_len=64)
            password = str(data.get("password", ""))
            rl_key = self._client_key(username)
            if self._is_rate_limited(rl_key):
                self.send_json(429, {
                    "success": False,
                    "error": "Demasiados intentos fallidos. Acceso bloqueado temporalmente por seguridad (5 min).",
                })
                return

            if not username or not password:
                self._record_failed_login(rl_key)
                self.send_json(400, {"success": False, "error": "Ingrese usuario y contraseña."})
                return

            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            cur = conn.cursor()
            cur.execute("SELECT id, username, name, role, status, password_hash, salt FROM users WHERE username = ?", (username,))
            row = cur.fetchone()
            conn.close()

            if not row or row["status"] != "ACTIVO" or not verify_password(password, row["password_hash"], row["salt"]):
                self._record_failed_login(rl_key)
                self.send_json(401, {"success": False, "error": "Credenciales inválidas o cuenta inactiva."})
                return

            self._clear_failed_logins(rl_key)
            user_obj = {
                "id": row["id"],
                "username": row["username"],
                "name": row["name"],
                "role": row["role"],
            }
            token = create_token(user_obj)
            self.send_json(200, {"success": True, "token": token, "user": user_obj})
            return

        # 2. Registro de usuarios: SOLO ADMIN TOTAL (bloquea escalación de privilegios)
        if path == "/api/v1/users":
            auth_user = self.require_auth(allowed_roles={"ADMIN TOTAL"})
            if not auth_user:
                return
            raw_username = str(data.get("username", "")).strip()
            raw_name = str(data.get("name", "")).strip()
            if has_xss_payload(raw_username) or has_xss_payload(raw_name):
                self.send_json(400, {"success": False, "error": "Caracteres no permitidos en nombre o usuario."})
                return
            username = sanitize_text(raw_username, max_len=40)
            name = sanitize_text(raw_name, max_len=120)
            role = data.get("role", "OPERADOR")
            status = data.get("status", "ACTIVO")
            password = str(data.get("password", ""))

            if not re.match(r"^[A-Za-z0-9_.\-]{3,40}$", username):
                self.send_json(400, {"success": False, "error": "Usuario inválido (3-40 caracteres alfanuméricos)."})
                return
            if len(password) < 8:
                self.send_json(400, {"success": False, "error": "La contraseña debe tener al menos 8 caracteres."})
                return
            if role not in ALLOWED_ROLES or status not in ALLOWED_STATUS:
                self.send_json(400, {"success": False, "error": "Rol o estado inválido."})
                return

            pw_hash, salt = hash_password(password)
            conn = sqlite3.connect(DB_FILE)
            cur = conn.cursor()
            try:
                cur.execute(
                    "INSERT INTO users (username, name, role, status, password_hash, salt, created_at) VALUES (?,?,?,?,?,?,?)",
                    (username, name, role, status, pw_hash, salt, datetime.now().isoformat()),
                )
                uid = cur.lastrowid
                conn.commit()
                conn.close()
                self.send_json(201, {
                    "success": True,
                    "user": {"id": uid, "username": username, "name": name, "role": role, "status": status},
                })
            except sqlite3.IntegrityError:
                conn.close()
                self.send_json(409, {"success": False, "error": "El nombre de usuario ya existe."})
            return

        # 3. Movimientos de inventario (ADMIN TOTAL, GESTOR ALMACÉN, OPERADOR)
        if path == "/api/v1/movements":
            auth_user = self.require_auth(allowed_roles={"ADMIN TOTAL", "GESTOR ALMACÉN", "OPERADOR"})
            if not auth_user:
                return

            code = sanitize_text(data.get("barcodeOrSku", ""), max_len=80)
            m_type = str(data.get("movementType", "INBOUND")).upper()
            if m_type not in ALLOWED_MOVEMENTS:
                self.send_json(400, {"success": False, "error": "Tipo de movimiento inválido."})
                return

            try:
                qty = int(data.get("quantity", 0))
            except (TypeError, ValueError):
                self.send_json(400, {"success": False, "error": "Cantidad debe ser un número entero."})
                return
            if qty < 1 or qty > 100000:
                self.send_json(400, {"success": False, "error": "Cantidad fuera de rango válido (1 a 100,000)."})
                return

            ref_guide = sanitize_text(data.get("referenceGuide", ""), max_len=80)
            if has_xss_payload(data.get("referenceGuide", "")):
                self.send_json(400, {"success": False, "error": "Guía de remisión contiene caracteres prohibidos."})
                return

            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            cur = conn.cursor()
            cur.execute("SELECT * FROM products WHERE barcode = ? OR UPPER(sku) = UPPER(?)", (code, code))
            prod = cur.fetchone()
            if not prod:
                conn.close()
                self.send_json(404, {"success": False, "error": "Producto no encontrado."})
                return

            prod_dict = dict(prod)
            prev_stock = int(prod_dict["stock_current"])
            if m_type == "OUTBOUND":
                if prev_stock < qty:
                    conn.close()
                    self.send_json(400, {"success": False, "error": f"Stock insuficiente (disponible: {prev_stock})."})
                    return
                res_stock = prev_stock - qty
            elif m_type == "ADJUSTMENT":
                if auth_user["role"] not in {"ADMIN TOTAL", "GESTOR ALMACÉN"}:
                    conn.close()
                    self.send_json(403, {"success": False, "error": "Solo Administrador o Gestor pueden registrar ajustes."})
                    return
                res_stock = qty
            else:
                res_stock = prev_stock + qty

            status = "IN_STOCK"
            if res_stock == 0:
                status = "OUT_OF_STOCK"
            elif res_stock <= int(prod_dict["stock_min"]):
                status = "LOW_STOCK"

            now_iso = datetime.now().isoformat()
            cur.execute("UPDATE products SET stock_current = ?, status = ?, last_scanned_at = ? WHERE id = ?", (res_stock, status, now_iso, prod_dict["id"]))
            mov_id = f"mov-{int(time.time() * 1000)}"
            cur.execute(
                "INSERT INTO inventory_movements VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                (
                    mov_id, m_type, prod_dict["id"], prod_dict["sku"], prod_dict["name"],
                    qty, prod_dict["unit_weight_kg"], round(qty * prod_dict["unit_weight_kg"], 3),
                    prev_stock, res_stock, prod_dict["barcode"], ref_guide, auth_user["name"], now_iso,
                ),
            )
            if res_stock == 0 or res_stock <= int(prod_dict["stock_min"]):
                cur.execute(
                    "INSERT INTO alerts VALUES (?,?,?,?,?,?,?,?,?,?)",
                    (
                        "alt-" + mov_id, prod_dict["id"], prod_dict["sku"], prod_dict["name"],
                        "STOCK_OUT" if res_stock == 0 else "STOCK_CRITICAL",
                        "CRITICAL" if res_stock == 0 else "WARNING",
                        f"Stock Agotado: {prod_dict['name']}" if res_stock == 0 else f"Stock Crítico ({res_stock} uds): {prod_dict['name']}",
                        "Alerta generada automáticamente tras movimiento Kardex.", 0, now_iso,
                    ),
                )
            conn.commit()
            conn.close()
            self.send_json(201, {"success": True, "id": mov_id, "resultingStock": res_stock})
            return

        # 4. Crear producto (ADMIN TOTAL, GESTOR ALMACÉN)
        if path == "/api/v1/products":
            auth_user = self.require_auth(allowed_roles={"ADMIN TOTAL", "GESTOR ALMACÉN"})
            if not auth_user:
                return

            for field in ("sku", "barcode", "name", "category", "brand", "model"):
                if has_xss_payload(data.get(field, "")):
                    self.send_json(400, {"success": False, "error": f"Contenido peligroso detectado en campo '{field}'."})
                    return

            sku = sanitize_text(data.get("sku", ""), max_len=40).upper()
            barcode = sanitize_text(data.get("barcode", ""), max_len=40)
            name = sanitize_text(data.get("name", ""), max_len=160)
            if not sku or not barcode or not name:
                self.send_json(400, {"success": False, "error": "SKU, código de barras y nombre son obligatorios."})
                return

            try:
                unit_weight = float(data.get("unitWeightKg", 1.0))
                unit_price = float(data.get("unitPrice", 0.0))
                stock_cur = int(data.get("stockCurrent", 0))
                stock_min = int(data.get("stockMin", 3))
                stock_max = int(data.get("stockMax", max(20, stock_cur * 2)))
            except (TypeError, ValueError):
                self.send_json(400, {"success": False, "error": "Valores numéricos inválidos."})
                return

            if unit_weight < 0 or unit_price < 0 or stock_cur < 0 or stock_min < 0 or stock_max < stock_min:
                self.send_json(400, {"success": False, "error": "No se permiten precios, pesos ni stocks negativos."})
                return

            img_url = sanitize_image_url(data.get("imageUrl", ""))
            if img_url is None:
                self.send_json(400, {"success": False, "error": "URL de imagen inválida o no permitida."})
                return

            status = "OUT_OF_STOCK" if stock_cur == 0 else ("LOW_STOCK" if stock_cur <= stock_min else "IN_STOCK")
            new_id = sanitize_text(data.get("id", f"d{int(time.time() * 1000)}"), max_len=40)
            now_iso = datetime.now().isoformat()

            conn = sqlite3.connect(DB_FILE)
            cur = conn.cursor()
            try:
                cur.execute(
                    "INSERT INTO products VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                    (
                        new_id, sku, barcode, name,
                        sanitize_text(data.get("category", "Servidores & Redes"), 80),
                        sanitize_text(data.get("locationCode", "SEC-A • EST-01 • NIV-1"), 60),
                        sanitize_text(data.get("sectionName", "Sección General"), 80),
                        sanitize_text(data.get("rack", "EST-01"), 20),
                        sanitize_text(data.get("shelfLevel", "NIV-1"), 20),
                        unit_weight, unit_price, stock_cur, stock_min, stock_max,
                        status,
                        sanitize_text(data.get("brand", "Croll Tech"), 80),
                        sanitize_text(data.get("model", "Genérico"), 80),
                        sanitize_text(data.get("batchNumber", "LOTE-2026"), 40),
                        img_url, now_iso, now_iso,
                    ),
                )
                conn.commit()
                conn.close()
                self.send_json(201, {"success": True, "id": new_id})
            except sqlite3.IntegrityError:
                conn.close()
                self.send_json(409, {"success": False, "error": "Ya existe un producto con ese SKU o código de barras."})
            return

        self.send_json(404, {"success": False, "error": "Endpoint no encontrado."})

    def do_PUT(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        data, err = self.read_json_body()
        if err:
            self.send_json(400, {"success": False, "error": err})
            return

        # Actualizar usuario: SOLO ADMIN TOTAL
        if path.startswith("/api/v1/users/"):
            auth_user = self.require_auth(allowed_roles={"ADMIN TOTAL"})
            if not auth_user:
                return
            try:
                uid = int(path.replace("/api/v1/users/", "", 1).strip())
            except ValueError:
                self.send_json(400, {"success": False, "error": "ID de usuario inválido."})
                return

            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            cur = conn.cursor()
            cur.execute("SELECT * FROM users WHERE id = ?", (uid,))
            existing = cur.fetchone()
            if not existing:
                conn.close()
                self.send_json(404, {"success": False, "error": "Usuario no encontrado."})
                return

            if has_xss_payload(data.get("username", "")) or has_xss_payload(data.get("name", "")):
                conn.close()
                self.send_json(400, {"success": False, "error": "Caracteres no permitidos."})
                return

            new_username = sanitize_text(data.get("username", existing["username"]), 40)
            new_name = sanitize_text(data.get("name", existing["name"]), 120)
            new_role = data.get("role", existing["role"])
            new_status = data.get("status", existing["status"])

            if existing["username"] == "admin" and (new_role != "ADMIN TOTAL" or new_status != "ACTIVO"):
                conn.close()
                self.send_json(400, {"success": False, "error": "No se puede degradar ni desactivar al administrador principal."})
                return
            if new_role not in ALLOWED_ROLES or new_status not in ALLOWED_STATUS:
                conn.close()
                self.send_json(400, {"success": False, "error": "Rol o estado inválido."})
                return

            new_pwd = str(data.get("password", "") or "")
            if new_pwd:
                if len(new_pwd) < 8:
                    conn.close()
                    self.send_json(400, {"success": False, "error": "La nueva contraseña debe tener al menos 8 caracteres."})
                    return
                pw_hash, salt = hash_password(new_pwd)
                cur.execute(
                    "UPDATE users SET username = ?, name = ?, role = ?, status = ?, password_hash = ?, salt = ? WHERE id = ?",
                    (new_username, new_name, new_role, new_status, pw_hash, salt, uid),
                )
            else:
                cur.execute(
                    "UPDATE users SET username = ?, name = ?, role = ?, status = ? WHERE id = ?",
                    (new_username, new_name, new_role, new_status, uid),
                )
            conn.commit()
            conn.close()
            self.send_json(200, {"success": True, "id": uid})
            return

        # Actualizar producto (ADMIN TOTAL, GESTOR ALMACÉN)
        if path.startswith("/api/v1/products/"):
            auth_user = self.require_auth(allowed_roles={"ADMIN TOTAL", "GESTOR ALMACÉN"})
            if not auth_user:
                return
            prod_id = sanitize_text(path.replace("/api/v1/products/", "", 1).strip(), 40)
            for field in ("sku", "barcode", "name", "category"):
                if has_xss_payload(data.get(field, "")):
                    self.send_json(400, {"success": False, "error": "Contenido peligroso detectado."})
                    return

            if data.get("unitPrice") is not None and float(data.get("unitPrice")) < 0:
                self.send_json(400, {"success": False, "error": "El precio no puede ser negativo."})
                return
            if data.get("unitWeightKg") is not None and float(data.get("unitWeightKg")) < 0:
                self.send_json(400, {"success": False, "error": "El peso no puede ser negativo."})
                return
            if data.get("stockCurrent") is not None and int(data.get("stockCurrent")) < 0:
                self.send_json(400, {"success": False, "error": "El stock no puede ser negativo."})
                return

            img_url = None
            if data.get("imageUrl"):
                img_url = sanitize_image_url(data.get("imageUrl"))
                if img_url is None:
                    self.send_json(400, {"success": False, "error": "URL de imagen no permitida."})
                    return

            conn = sqlite3.connect(DB_FILE)
            cur = conn.cursor()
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
                    sanitize_text(data.get("name"), 160) if data.get("name") else None,
                    sanitize_text(data.get("sku"), 40).upper() if data.get("sku") else None,
                    sanitize_text(data.get("barcode"), 40) if data.get("barcode") else None,
                    sanitize_text(data.get("category"), 80) if data.get("category") else None,
                    float(data["unitWeightKg"]) if data.get("unitWeightKg") is not None else None,
                    float(data["unitPrice"]) if data.get("unitPrice") is not None else None,
                    int(data["stockCurrent"]) if data.get("stockCurrent") is not None else None,
                    int(data["stockMin"]) if data.get("stockMin") is not None else None,
                    sanitize_text(data.get("locationCode"), 60) if data.get("locationCode") else None,
                    img_url,
                    datetime.now().isoformat(),
                    prod_id,
                ))
                conn.commit()
                conn.close()
                self.send_json(200, {"success": True, "id": prod_id})
            except sqlite3.Error:
                conn.close()
                self.send_json(400, {"success": False, "error": "Error al actualizar producto (verifique SKU/código único)."})
            return

        # Resolver alerta
        if path.startswith("/api/v1/alerts/") and path.endswith("/resolve"):
            auth_user = self.require_auth(allowed_roles={"ADMIN TOTAL", "GESTOR ALMACÉN", "OPERADOR"})
            if not auth_user:
                return
            alert_id = sanitize_text(path.split("/api/v1/alerts/", 1)[1].rsplit("/resolve", 1)[0], 60)
            conn = sqlite3.connect(DB_FILE)
            cur = conn.cursor()
            cur.execute("UPDATE alerts SET is_resolved = 1 WHERE id = ?", (alert_id,))
            conn.commit()
            conn.close()
            self.send_json(200, {"success": True, "id": alert_id})
            return

        self.send_json(404, {"success": False, "error": "Endpoint no encontrado."})

    def do_DELETE(self):
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path.startswith("/api/v1/users/"):
            auth_user = self.require_auth(allowed_roles={"ADMIN TOTAL"})
            if not auth_user:
                return
            try:
                uid = int(path.replace("/api/v1/users/", "", 1).strip())
            except ValueError:
                self.send_json(400, {"success": False, "error": "ID inválido."})
                return
            conn = sqlite3.connect(DB_FILE)
            conn.row_factory = sqlite3.Row
            cur = conn.cursor()
            cur.execute("SELECT username FROM users WHERE id = ?", (uid,))
            row = cur.fetchone()
            if not row:
                conn.close()
                self.send_json(404, {"success": False, "error": "Usuario no encontrado."})
                return
            if row["username"] == "admin":
                conn.close()
                self.send_json(400, {"success": False, "error": "No se puede eliminar el administrador principal."})
                return
            cur.execute("DELETE FROM users WHERE id = ?", (uid,))
            conn.commit()
            conn.close()
            self.send_json(200, {"success": True, "deletedId": uid})
            return

        if path.startswith("/api/v1/products/"):
            auth_user = self.require_auth(allowed_roles={"ADMIN TOTAL", "GESTOR ALMACÉN"})
            if not auth_user:
                return
            prod_id = sanitize_text(path.replace("/api/v1/products/", "", 1).strip(), 40)
            conn = sqlite3.connect(DB_FILE)
            cur = conn.cursor()
            cur.execute("DELETE FROM products WHERE id = ?", (prod_id,))
            conn.commit()
            conn.close()
            self.send_json(200, {"success": True, "deletedId": prod_id})
            return

        self.send_json(404, {"success": False, "error": "Endpoint no encontrado."})


class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    init_db()
    port = int(os.environ.get("PORT", 8080))
    server = ThreadedHTTPServer(("0.0.0.0", port), CrollApiHandler)
    print(f"[CROLL BACKEND v1.2.0] Servidor REST seguro escuchando en http://0.0.0.0:{port}/api/v1")
    server.serve_forever()
