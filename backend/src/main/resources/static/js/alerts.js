/**
 * INVENTARIOS CROLL - GESTIÓN DE ALERTAS Y NOTIFICACIONES
 */

class AlertManager {
    constructor() {
        this.alerts = [
            {
                id: "alt-1",
                sku: "CROLL-ELE-202",
                productName: "Microcontrolador ESP32-S3 Dual Core WiFi/BLE 5.0 (Pack x10)",
                type: "STOCK_OUT",
                severity: "CRITICAL",
                title: "Stock Agotado (0 Unidades)",
                message: "No quedan existencias disponibles en Sección B. Requiere reabastecimiento urgente.",
                timestamp: "Hoy, 10:45 AM",
                resolved: false
            },
            {
                id: "alt-2",
                sku: "CROLL-CMP-304",
                productName: "Procesador AMD Ryzen 9 7950X3D 16 Cores 32 Threads 5.7GHz",
                type: "STOCK_CRITICAL",
                severity: "WARNING",
                title: "Stock Crítico (2 Unidades)",
                message: "El stock está por debajo del umbral mínimo establecido de 5 unidades en Sección C.",
                timestamp: "Hoy, 09:20 AM",
                resolved: false
            },
            {
                id: "alt-3",
                sku: "CROLL-SNS-402",
                productName: "Cámara Industrial Machine Vision Sony Pregius 24.5MP Global Shutter",
                type: "STOCK_CRITICAL",
                severity: "WARNING",
                title: "Stock Crítico (1 Unidad)",
                message: "Queda solo 1 unidad disponible (Mínimo requerido: 3). Programar reposición.",
                timestamp: "Hoy, 08:15 AM",
                resolved: false
            }
        ];
    }

    getActiveAlerts() {
        return this.alerts.filter(a => !a.resolved);
    }

    addAlert(alertData) {
        const newAlert = {
            id: "alt-" + Date.now(),
            ...alertData,
            timestamp: "Justo ahora",
            resolved: false
        };
        this.alerts.unshift(newAlert);
        return newAlert;
    }

    resolveAlert(id) {
        const a = this.alerts.find(item => item.id === id);
        if (a) a.resolved = true;
    }
}

window.alertManager = new AlertManager();
