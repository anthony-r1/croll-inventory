/**
 * INVENTARIOS CROLL - GRÁFICOS Y MÉTRICAS EN TIEMPO REAL
 */

class StatsManager {
    constructor() {
        this.flowChart = null;
        this.categoryChart = null;
    }

    renderCharts() {
        if (typeof Chart === 'undefined') return;

        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        const textColor = isDark ? "#94a3b8" : "#475569";
        const gridColor = isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(0, 0, 0, 0.06)";

        // Gráfico 1: Entradas vs Salidas
        const ctxFlow = document.getElementById("flow-chart-canvas");
        if (ctxFlow) {
            if (this.flowChart) this.flowChart.destroy();
            this.flowChart = new Chart(ctxFlow, {
                type: 'line',
                data: {
                    labels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Hoy'],
                    datasets: [
                        {
                            label: 'Entradas (Stock-In)',
                            data: [35, 65, 45, 80, 55, 25, 70],
                            borderColor: '#0077b6',
                            backgroundColor: 'rgba(0, 119, 182, 0.1)',
                            fill: true,
                            tension: 0.35,
                            borderWidth: 2.5
                        },
                        {
                            label: 'Salidas (Despachos)',
                            data: [25, 48, 38, 62, 44, 18, 52],
                            borderColor: '#e67e22',
                            backgroundColor: 'rgba(230, 126, 34, 0.08)',
                            fill: true,
                            tension: 0.35,
                            borderWidth: 2.5
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { labels: { color: textColor, font: { family: 'Plus Jakarta Sans', weight: '700' } } }
                    },
                    scales: {
                        x: { grid: { color: gridColor }, ticks: { color: textColor } },
                        y: { grid: { color: gridColor }, ticks: { color: textColor } }
                    }
                }
            });
        }

        // Gráfico 2: Distribución por Categorías
        const ctxCat = document.getElementById("category-chart-canvas");
        if (ctxCat) {
            if (this.categoryChart) this.categoryChart.destroy();
            this.categoryChart = new Chart(ctxCat, {
                type: 'doughnut',
                data: {
                    labels: ['Servidores & Redes', 'Componentes & Electrónica', 'Hardware & Computación', 'Sensores & Automatización', 'Accesorios Eléctricos'],
                    datasets: [{
                        data: [33.7, 1.6, 2.24, 0.38, 14.5],
                        backgroundColor: [
                            '#0077b6',
                            '#0284c7',
                            '#10b981',
                            '#8b5cf6',
                            '#f59e0b'
                        ],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: { color: textColor, font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' } }
                        }
                    },
                    cutout: '68%'
                }
            });
        }
    }
}

window.statsManager = new StatsManager();
