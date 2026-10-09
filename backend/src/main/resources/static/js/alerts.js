/**
 * INVENTARIOS CROLL - GESTIÓN DE ALERTAS Y NOTIFICACIONES
 */

class AlertManager {
    constructor() {
        this.alerts = [
            {
                id: "alt-1",
                sku: "CROLL-HER-202",
                productName: "Juego de Dados de Impacto 19mm - 65mm",
                type: "STOCK_OUT",
                severity: "CRITICAL",
                title: "Stock Agotado (0 Unidades)",
                message: "No quedan existencias disponibles en almacén central. Requiere reabastecimiento urgente.",
                timestamp: "Hoy, 10:45 AM",
                resolved: false
            },
            {
                id: "alt-2",
                sku: "CROLL-EPP-302",
                productName: "Respirador Media Cara con Filtros 7093 P100",
                type: "STOCK_CRITICAL",
                severity: "WARNING",
                title: "Stock Crítico (2 Unidades)",
                message: "El stock está por debajo del umbral mínimo establecido de 20 unidades.",
                timestamp: "Hoy, 09:20 AM",
                resolved: false
            },
            {
                id: "alt-3",
                sku: "CROLL-MAQ-102",
                productName: "Motor Eléctrico Trifásico 75 kW 440V",
                type: "STOCK_CRITICAL",
                severity: "WARNING",
                title: "Stock Bajo (3 Unidades)",
                message: "Quedan 3 unidades (Mínimo requerido: 4). Programar reposición.",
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
