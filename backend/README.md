# Backend Spring Boot 3 - Inventarios Croll

API REST empresarial construida con **Java 17** y **Spring Boot 3.2**, conectada a **PostgreSQL** para la administración de inventarios, lectores de escáner en tiempo real, pesaje y alertas.

## 🚀 Arquitectura y Capas

- `com.croll.inventory.controller`: Endpoints REST con OpenAPI 3 / Swagger.
- `com.croll.inventory.service`: Reglas de negocio (validación de stock, cálculo de pesos, alertas automáticas, Kardex).
- `com.croll.inventory.repository`: Repositorios JPA con búsquedas indexadas y agregaciones SQL.
- `com.croll.inventory.model`: Entidades JPA (`Product`, `Category`, `InventoryMovement`, `Alert`).
- `com.croll.inventory.dto`: Objetos de transferencia de datos con validaciones `jakarta.validation`.
- `com.croll.inventory.config`: CORS para Vercel, Swagger UI, Seguridad.

## ⚙️ Requisitos y Ejecución Local

1. Tener Java 17+ y Maven instalados (o Docker).
2. Configurar la conexión a PostgreSQL en `src/main/resources/application.yml`.
3. Ejecutar:
```bash
mvn spring-boot:run
```

4. Documentación interactiva Swagger UI:
👉 `http://localhost:8080/api/v1/swagger-ui.html`
