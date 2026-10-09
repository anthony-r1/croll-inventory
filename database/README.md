# Base de Datos PostgreSQL - Inventarios Croll

Este directorio contiene las definiciones de la base de datos relacional para el sistema **Inventarios Croll**, optimizada para alto volumen de lecturas/escrituras en escaneo de códigos de barra, cálculo de pesos por lote y alertas automáticas de stock.

## 📁 Archivos

- `init.sql`: Definición del esquema (DDL), índices B-Tree, triggers automáticos para estados (`OUT_OF_STOCK`, `LOW_STOCK`, `IN_STOCK`), cálculo de peso total en tiempo de inserción y generación de alertas.
- `seed_data.sql`: Datos maestros iniciales de usuarios, categorías industriales, ubicaciones de almacén, productos con pesos calibrados y movimientos históricos.

## 🚀 Despliegue Rápido con Docker

Para levantar la base de datos localmente:

```bash
docker-compose up -d postgres
```

O conectarte con cualquier cliente PostgreSQL (DBeaver, pgAdmin, DataGrip, VSCode):
- **Host**: `localhost`
- **Puerto**: `5432`
- **Database**: `croll_inventory_db`
- **Usuario**: `croll_admin`
- **Contraseña**: `CrollSecure2026!`
