# 📦 INVENTARIOS CROLL - Arquitectura Backend & Base de Datos

Sistema Integral y Profesional de Gestión de Inventarios, Pesaje, Escaneo Láser y Control de Stock para Almacén Central.

---

## 🏛️ Estructura del Proyecto

El proyecto está consolidado en **2 únicas carpetas profesionales** (Backend con Java Spring Boot + Base de Datos PostgreSQL):

```text
Croll/
├── backend/                            # Backend Java Spring Boot 3 + Recursos Web Embebidos
│   ├── pom.xml                         # Dependencias Maven (Spring Web, JPA, PostgreSQL, Swagger)
│   ├── Dockerfile                      # Contenedor de producción
│   ├── server.py                       # Servidor de ejecución y puente en tiempo real
│   └── src/main/
│       ├── java/com/croll/inventory/   # Arquitectura por capas Spring Boot
│       │   ├── config/                 # Configuración CORS y Swagger OpenAPI
│       │   ├── controller/             # Endpoints REST (Productos, Kardex, Alertas, KPIs)
│       │   ├── dto/                    # Objetos DTO con validaciones
│       │   ├── model/                  # Entidades JPA (Product, Category, Movement, Alert)
│       │   ├── repository/             # Consultas JPA e índices
│       │   ├── service/                # Lógica de pesaje, alertas y transacciones
│       │   └── exception/              # Manejo global de excepciones
│       └── resources/
│           ├── application.yml         # Configuración Spring y base de datos
│           └── static/                 # Vistas Web integradas en el Backend
│               ├── index.html          # Portal de Acceso (Login) + Dashboard Modular Minsur Style
│               ├── assets/             # Logo oficial Croll
│               ├── css/
│               │   ├── style.css       # Sistema de diseño con selector Sol (Claro) / Luna (Oscuro)
│               │   └── components.css  # Componentes de escáner láser, tablas y tarjetas
│               └── js/
│                   ├── icons.js        # Librería de iconos vectoriales SVG (Sin emojis)
│                   ├── app.js          # Enrutador de vistas aisladas y control de sesión
│                   ├── inventory.js    # Catálogo, existencias y filtros por peso
│                   ├── scanner.js      # Escáner de cámara y lector láser
│                   ├── alerts.js       # Gestión de alertas de stock crítico
│                   ├── stats.js        # Gráficos con Chart.js y KPIs
│                   └── reports.js      # Exportador CSV/Excel e impresión PDF
│
├── database/                           # Base de Datos PostgreSQL
│   ├── init.sql                        # DDL con tablas, índices B-Tree y triggers automáticos
│   ├── seed_data.sql                   # Datos semilla con pesos calibrados y códigos de barra
│   └── README.md                       # Documentación técnica
│
└── docker-compose.yml                  # Orquestador Postgres + Backend
```

---

## 🔐 Seguridad y Acceso (v1.2.0 — OWASP Hardened)

- **Producción:** [https://croll-inventory.vercel.app/](https://croll-inventory.vercel.app/) | [https://croll-inventory.onrender.com/](https://croll-inventory.onrender.com/)
- **Local:** [http://localhost:8080/](http://localhost:8080/)
- **Seguridad:** Autenticación server-side con PBKDF2-HMAC-SHA256, tokens firmados HMAC-SHA256, RBAC estricto (4 roles), protección anti-fuerza bruta (429), anti-XSS, anti-SQLi y cabeceras CSP/X-Frame-Options. Configure sus credenciales mediante variables de entorno (ver `.env.example`).

---

## 🚀 Vistas Modulares Aisladas

El dashboard implementa navegación modular donde cada sección funciona de forma independiente:

1. **Resumen Estadístico (Inicio):**
   - KPIs globales en tiempo real (SKUs totales, Áreas operativas, Movimientos hoy, Disponibilidad 98.5%).
   - Gráfico de Entradas (Stock-In) vs Despachos.
   - Gráfico de Distribución de Peso por Categoría.
   - Accesos directos por Área Operativa.
   - Widget de Alertas Activas.
2. **Bitácora (Historial / Kardex):**
   - Vista exclusiva para auditoría de movimientos con exportación a CSV.
3. **Áreas Operativas (Maquinaria, Herramientas, EPP, Eléctrico, Químico):**
   - Catálogo específico con filtros por peso (<1kg, 1-50kg, >50kg/Ton) y registro de nuevos productos.
4. **Estación de Escáner:**
   - Estación de escaneo láser con cámara WebRTC, lector de código de barras y cálculo automático de tonelaje.
5. **Alertas de Stock:**
   - Centro de resolución de roturas de stock y niveles de seguridad.
6. **Reportes Valorizados:**
   - Reporte ejecutivo con subtotales, descarga en CSV e impresión en PDF.
7. **Gestión de Usuarios (CRUD):**
   - Directorio de usuarios y roles de almacén.
8. **Selector de Tema:**
   - Alterna entre **Modo Claro (☀️ Sol)** y **Modo Oscuro (🌙 Luna)**.
