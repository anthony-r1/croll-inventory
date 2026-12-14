/**
 * INVENTARIOS CROLL - GRÁFICOS ANALÍTICOS EN TIEMPO REAL (ESTILO VIDEO)
 */

class StatsManager {
    constructor() {
        this.flowChart = null;
        this.reportsChart = null;
        this.currentPeriod = "monthly";
        this.currentReportPeriod = "30d";
    }

    getThemeColors() {
        const isDark = document.documentElement.getAttribute("data-theme") === "dark";
        return {
            isDark,
            text: isDark ? "#8a9c91" : "#627268",
            grid: isDark ? "rgba(255, 255, 255, 0.06)" : "rgba(17, 35, 25, 0.06)",
            tooltipBg: isDark ? "#1a2620" : "#ffffff",
            tooltipText: isDark ? "#eef4f0" : "#111b15",
            tooltipBorder: isDark ? "rgba(255, 255, 255, 0.1)" : "rgba(17, 35, 25, 0.08)",
            emerald: isDark ? "#6be5a6" : "#1d6f4a",
            emeraldFill: isDark ? "rgba(107, 229, 166, 0.18)" : "rgba(29, 111, 74, 0.14)",
            amber: isDark ? "#f0b849" : "#d99b26",
            blue: isDark ? "#60a5fa" : "#3b82f6",
            mutedLine: isDark ? "rgba(138, 156, 145, 0.45)" : "rgba(98, 114, 104, 0.38)"
        };
    }

    renderCharts(period = null) {
        if (typeof Chart === "undefined") return;
        if (period) this.currentPeriod = period;

        const c = this.getThemeColors();
        const ctxFlow = document.getElementById("flow-chart-canvas");
        if (!ctxFlow) return;

        if (this.flowChart) this.flowChart.destroy();

        const isWeekly = this.currentPeriod === "weekly";
        const labels = isWeekly
            ? ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Hoy"]
            : ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct"];

        const stockIn = isWeekly
            ? [18, 26, 21, 34, 29, 16, 38]
            : [14, 16, 22, 24, 21, 19, 18, 15, 23, 28];

        const stockOut = isWeekly
            ? [12, 19, 16, 24, 21, 11, 25]
            : [11, 13, 18, 19, 17, 15, 14, 12, 18, 21];

        const stockValue = isWeekly
            ? [42, 46, 44, 52, 49, 45, 58]
            : [46, 44, 48, 45, 43, 41, 39, 44, 47, 56];

        this.flowChart = new Chart(ctxFlow, {
            type: "bar",
            data: {
                labels,
                datasets: [
                    {
                        label: "Entradas (k S/.)",
                        data: stockIn,
                        backgroundColor: c.amber,
                        borderRadius: 6,
                        borderSkipped: false,
                        barPercentage: 0.72,
                        categoryPercentage: 0.68
                    },
                    {
                        label: "Salidas (k S/.)",
                        data: stockOut,
                        backgroundColor: c.emerald,
                        borderRadius: 6,
                        borderSkipped: false,
                        barPercentage: 0.72,
                        categoryPercentage: 0.68
                    },
                    {
                        label: "Valor Stock (x10k S/.)",
                        data: stockValue,
                        backgroundColor: c.blue,
                        borderRadius: 6,
                        borderSkipped: false,
                        barPercentage: 0.72,
                        categoryPercentage: 0.68
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: c.tooltipBg,
                        titleColor: c.tooltipText,
                        bodyColor: c.tooltipText,
                        borderColor: c.tooltipBorder,
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 12,
                        usePointStyle: true,
                        boxPadding: 5,
                        titleFont: { family: "Plus Jakarta Sans", weight: "800", size: 12 },
                        bodyFont: { family: "Plus Jakarta Sans", weight: "600", size: 11 }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        border: { display: false },
                        ticks: { color: c.text, font: { family: "Plus Jakarta Sans", size: 11, weight: "600" } }
                    },
                    y: {
                        border: { display: false, dash: [4, 4] },
                        grid: { color: c.grid },
                        ticks: {
                            color: c.text,
                            font: { family: "JetBrains Mono", size: 10 },
                            callback: (val) => `S/. ${val}k`
                        }
                    }
                }
            }
        });
    }

    renderReportsChart(period = null) {
        if (typeof Chart === "undefined") return;
        if (period) this.currentReportPeriod = period;

        const c = this.getThemeColors();
        const ctx = document.getElementById("reports-trend-canvas");
        if (!ctx) return;

        if (this.reportsChart) this.reportsChart.destroy();

        let labels, currentSeries, prevSeries;
        if (this.currentReportPeriod === "90d") {
            labels = ["Sem 1", "Sem 2", "Sem 3", "Sem 4", "Sem 5", "Sem 6", "Sem 7", "Sem 8", "Sem 9", "Sem 10", "Sem 11", "Sem 12"];
            currentSeries = [42, 68, 54, 88, 71, 95, 62, 79, 108, 86, 94, 118];
            prevSeries = [38, 52, 60, 72, 64, 70, 58, 69, 82, 75, 81, 92];
        } else if (this.currentReportPeriod === "year") {
            labels = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
            currentSeries = [180, 210, 195, 245, 260, 230, 290, 315, 285, 340, 365, 410];
            prevSeries = [150, 175, 182, 205, 215, 198, 240, 255, 248, 290, 305, 330];
        } else {
            labels = ["Día 1", "Día 4", "Día 7", "Día 10", "Día 13", "Día 16", "Día 19", "Día 22", "Día 25", "Día 28", "Hoy"];
            currentSeries = [12, 38, 22, 46, 31, 64, 28, 49, 36, 68, 54];
            prevSeries = [18, 29, 34, 26, 52, 40, 31, 44, 27, 42, 39];
        }

        const gradient = ctx.getContext("2d").createLinearGradient(0, 0, 0, 260);
        gradient.addColorStop(0, c.emeraldFill);
        gradient.addColorStop(1, "rgba(29, 111, 74, 0)");

        this.reportsChart = new Chart(ctx, {
            type: "line",
            data: {
                labels,
                datasets: [
                    {
                        label: "Periodo actual (k S/.)",
                        data: currentSeries,
                        borderColor: c.emerald,
                        backgroundColor: gradient,
                        fill: true,
                        tension: 0.42,
                        borderWidth: 2.5,
                        pointRadius: 0,
                        pointHoverRadius: 5,
                        pointHoverBackgroundColor: c.emerald
                    },
                    {
                        label: "Periodo anterior (k S/.)",
                        data: prevSeries,
                        borderColor: c.mutedLine,
                        backgroundColor: "transparent",
                        borderDash: [5, 5],
                        fill: false,
                        tension: 0.42,
                        borderWidth: 1.8,
                        pointRadius: 0,
                        pointHoverRadius: 4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: c.tooltipBg,
                        titleColor: c.tooltipText,
                        bodyColor: c.tooltipText,
                        borderColor: c.tooltipBorder,
                        borderWidth: 1,
                        padding: 12,
                        cornerRadius: 12,
                        usePointStyle: true
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        border: { display: false },
                        ticks: { color: c.text, font: { family: "Plus Jakarta Sans", size: 11, weight: "600" } }
                    },
                    y: {
                        border: { display: false },
                        grid: { color: c.grid },
                        ticks: {
                            color: c.text,
                            font: { family: "JetBrains Mono", size: 10 },
                            callback: (val) => `S/. ${val}k`
                        }
                    }
                }
            }
        });
    }
}

window.statsManager = new StatsManager();
