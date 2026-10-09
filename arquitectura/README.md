# 🏛️ ARQUITECTURA DE SOFTWARE & LOGÍSTICA - INVENTARIOS CROLL

Este directorio contiene los diagramas técnicos de alta resolución para la presentación ejecutiva del sistema **Inventarios Croll**.

---

## 📸 DIAGRAMAS EN ALTA RESOLUCIÓN INCLUIDOS

1. **`01_arquitectura_sistema.jpg`**: Arquitectura Multicapa en la Nube (Cliente, Hosting Render, Microservicios REST, Base de Datos Neon PostgreSQL y Redundancia).
2. **`02_arquitectura_almacen_espacial.jpg`**: Distribución 2D/3D del Almacén Físico (Secciones A-E, Racks EST-01 a 04, Niveles NIV-1 a 4, Control de Pesos y Lectores Láser).
3. **`03_modelo_datos_erd.jpg`**: Diagrama Entidad-Relación (ERD) de PostgreSQL en Neon (Esquema relacional de Productos, Ubicaciones, Kardex, Series y Alertas).

---

## 1. 🏗️ Capas de la Arquitectura del Sistema
- **Capa Cliente:** Frontend responsivo con Dashboard interactivo, Mapa 2D de Almacén, generador e impresor térmico de etiquetas (Code 128 / QR) y botones burbuja interactivos.
- **Capa Cloud:** Despliegue en Render Cloud mediante contenedor Docker ultra-optimizado con SSL TLS 1.3 automático.
- **Capa Backend:** Servicios REST con motor de Kardex en tiempo real, gestión de productos tecnológicos en Soles (S/.) y trazabilidad de series/MAC.
- **Capa de Persistencia:** Base de datos Serverless PostgreSQL en Neon con esquemas normalizados y pool de conexiones.

---

## 2. 🗺️ Topología Física del Almacén
- **Sección A (SEC-A):** Servidores Rack & Equipos de Red de Alto Rendimiento.
- **Sección B (SEC-B):** Componentes & Microelectrónica Industrial (PLCs, IoT, ESP32).
- **Sección C (SEC-C):** Hardware & Computación Premium (Workstations, GPUs RTX 4090).
- **Sección D (SEC-D):** Sensores Láser LiDAR 3D, Machine Vision & Escáneres.
- **Sección E (SEC-E):** Infraestructura Eléctrica, UPS Online & Gabinetes Rack 42U.
