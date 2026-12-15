/**
 * INVENTARIOS CROLL - GENERADOR DE REPORTES
 */

class ReportManager {
    exportToCSV() {
        const products = window.inventoryManager.getAll();
        const headers = ["SKU", "Codigo de Barra", "Nombre", "Categoria", "Peso Unitario (Kg)", "Precio Unitario (S/.)", "Stock Actual", "Stock Min", "Estado"];
        
        const rows = products.map(p => [
            `"${p.sku}"`,
            `"${p.barcode}"`,
            `"${p.name.replace(/"/g, '""')}"`,
            `"${p.category}"`,
            p.unitWeightKg,
            p.unitPrice,
            p.stockCurrent,
            p.stockMin,
            p.status
        ]);

        const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.setAttribute("href", url);
        link.setAttribute("download", `kardex_inventarios_croll_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        if (window.app) window.app.showToast("Reporte CSV generado exitosamente.");
    }

    printValuedReport() {
        if (window.app && typeof window.app.printCurrentView === "function") {
            window.app.printCurrentView();
        } else {
            document.body.classList.remove("printing-labels-modal", "printing-labels-inline");
            window.print();
        }
    }
}

window.reportManager = new ReportManager();
