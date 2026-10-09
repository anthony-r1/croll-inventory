/**
 * INVENTARIOS CROLL - CONTROLADOR PRINCIPAL & ENRUTADOR MODULAR
 * Credenciales: admin / admin123
 * Iconografía: SVG Vectorial Nativa (CrollIcons) con Sol / Luna
 */

class CrollApp {
    constructor() {
        this.isAuthenticated = localStorage.getItem("croll_auth_user") === "admin";
        this.currentTheme = localStorage.getItem("croll_theme") || "light";
        this.currentView = "summary"; // 'summary' | 'catalog' | 'kardex' | 'scanner' | 'alerts' | 'reports' | 'users'
        this.activeCategory = "ALL";
        this.activeWeight = "ALL";
        this.activeSearch = "";
        
        this.movements = [
            {
                type: "INBOUND",
                sku: "CROLL-SRV-101",
                productName: "Servidor Rack Dell PowerEdge R750 2U Dual Xeon",
                quantity: 5,
                unitWeight: 28.5,
                totalWeight: 142.5,
                guide: "GR-2026-0941",
                operator: "Administrador Croll",
                time: "10:30 AM"
            },
            {
                type: "OUTBOUND",
                sku: "CROLL-SRV-102",
                productName: "Switch Administrable Cisco Catalyst 48P PoE+ 10G",
                quantity: 2,
                unitWeight: 5.2,
                totalWeight: 10.4,
                guide: "DESP-8841",
                operator: "Administrador Croll",
                time: "09:15 AM"
            },
            {
                type: "OUTBOUND",
                sku: "CROLL-ELE-202",
                productName: "Microcontrolador ESP32-S3 Dual Core (Pack x10)",
                quantity: 5,
                unitWeight: 0.15,
                totalWeight: 0.75,
                guide: "DESP-8842",
                operator: "Administrador Croll",
                time: "08:45 AM"
            }
        ];

        this.editingProductId = null;
        this.editingUserId = null;

        const savedUsers = localStorage.getItem("croll_users_list");
        this.usersList = savedUsers ? JSON.parse(savedUsers) : [
            { id: 1, username: "admin", name: "Administrador Principal", role: "ADMIN TOTAL", status: "ACTIVO", password: "admin123" },
            { id: 2, username: "jefe_almacen", name: "Jefe de Almacén", role: "GESTOR ALMACÉN", status: "ACTIVO", password: "123" },
            { id: 3, username: "operador_scan", name: "Operador de Escáner", role: "OPERADOR", status: "ACTIVO", password: "123" }
        ];
    }

    init() {
        this.applyTheme(this.currentTheme);
        this.mountIcons();
        this.updateLiveDate();

        if (this.isAuthenticated) {
            this.showDashboard();
        } else {
            this.showLogin();
        }

        this.bindModalEvents();
        window.scanner.init();
    }

    mountIcons() {
        const I = window.CrollIcons;
        if (!I) return;

        // Login
        this.setHtml("icon-back-arrow", I.arrowLeft("", 16));
        this.setHtml("icon-user-slot", I.user("", 18));
        this.setHtml("icon-lock-slot", I.lock("", 18));
        this.setHtml("icon-key-slot", I.key("", 18));

        // Sidebar
        this.setHtml("icon-nav-chart", I.chart("", 18));
        this.setHtml("icon-nav-kardex", I.fileText("", 18));
        this.setHtml("icon-nav-map", I.map("", 18));
        this.setHtml("icon-nav-serials", I.shieldCheck("", 18));
        this.setHtml("icon-nav-labels", I.tag("", 18));
        this.setHtml("icon-nav-serv", I.server("", 18));
        this.setHtml("icon-nav-cpu", I.cpu("", 18));
        this.setHtml("icon-nav-comp", I.monitor("", 18));
        this.setHtml("icon-nav-zap", I.zap("", 18));
        this.setHtml("icon-nav-box", I.box("", 18));
        this.setHtml("icon-nav-barcode", I.barcode("", 18));
        this.setHtml("icon-nav-alert", I.alertTriangle("", 18));
        this.setHtml("icon-nav-report", I.fileText("", 18));
        this.setHtml("icon-nav-users", I.user("", 18));

        // Header & Actions
        this.setHtml("icon-logout-slot", I.logout("", 16));
        this.setHtml("icon-calendar-slot", I.calendar("", 16));
        this.setHtml("icon-search-slot", I.search("", 16));
        this.setHtml("icon-plus-slot", I.plus("", 16));
        this.setHtml("icon-download-slot", I.download("", 16));
        this.setHtml("icon-plus-slot-serials", I.plus("", 16));
        this.setHtml("icon-print-slot", I.printer("", 16));

        // Kardex Toolbar Icons
        this.setHtml("icon-search-slot-kardex", I.search("", 16));
        this.setHtml("icon-plus-slot-kardex", I.plus("", 16));
        this.setHtml("icon-download-slot-kardex", I.download("", 16));

        // Stats Icons
        this.setHtml("stat-icon-skus", I.cpu("", 26));
        this.setHtml("stat-icon-areas", I.layers("", 26));
        this.setHtml("stat-icon-moves", I.fileText("", 26));
        this.setHtml("stat-icon-health", I.trendingUp("", 26));

        // Area Grid Icons
        this.setHtml("area-icon-1", I.server("", 20));
        this.setHtml("area-icon-2", I.cpu("", 20));
        this.setHtml("area-icon-3", I.monitor("", 20));
        this.setHtml("area-icon-4", I.zap("", 20));
        this.setHtml("area-icon-5", I.box("", 20));
        this.setHtml("area-icon-6", I.barcode("", 20));
    }

    setHtml(id, html) {
        const el = document.getElementById(id);
        if (el) el.innerHTML = html;
    }

    updateLiveDate() {
        const dateEl = document.getElementById("live-date-text");
        if (dateEl) {
            const now = new Date();
            const day = String(now.getDate()).padStart(2, '0');
            const month = String(now.getMonth() + 1).padStart(2, '0');
            const year = now.getFullYear();
            dateEl.textContent = `Hoy: ${day}/${month}/${year}`;
        }
    }

    handleLogin() {
        const u = document.getElementById("login-username").value.trim();
        const p = document.getElementById("login-password").value.trim();

        if (u === "admin" && p === "admin123") {
            this.isAuthenticated = true;
            localStorage.setItem("croll_auth_user", "admin");
            this.showDashboard();
            this.showToast("Bienvenido a Inventarios Croll");
        } else {
            this.showToast("Credenciales inválidas. Use admin / admin123", "error");
            window.scanner.playBeep(false);
        }
    }

    handleLogout() {
        this.isAuthenticated = false;
        localStorage.removeItem("croll_auth_user");
        this.showLogin();
        this.showToast("Sesión finalizada.");
    }

    showLogin() {
        document.getElementById("login-view").style.display = "flex";
        document.getElementById("dashboard-view").style.display = "none";
    }

    showDashboard() {
        document.getElementById("login-view").style.display = "none";
        document.getElementById("dashboard-view").style.display = "flex";
        this.navigate("summary");
    }

    toggleTheme() {
        this.currentTheme = this.currentTheme === "light" ? "dark" : "light";
        this.applyTheme(this.currentTheme);
        localStorage.setItem("croll_theme", this.currentTheme);
        if (window.statsManager) window.statsManager.renderCharts();
    }

    applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);
        const iconSlot = document.getElementById("theme-btn-icon");
        const textSlot = document.getElementById("theme-btn-text");

        if (iconSlot) {
            // Sol en modo claro, Luna en modo oscuro
            iconSlot.innerHTML = theme === "light" 
                ? window.CrollIcons.sun("", 18) 
                : window.CrollIcons.moon("", 18);
        }

        if (textSlot) {
            textSlot.textContent = theme === "light" ? "Modo Claro" : "Modo Oscuro";
        }
    }

    navigate(viewName, param = null) {
        this.currentView = viewName;

        // Actualizar clase activa en sidebar
        document.querySelectorAll(".sidebar-item").forEach(item => {
            const nav = item.getAttribute("data-nav");
            item.classList.toggle("active", nav === viewName || (viewName === 'catalog' && nav === this.activeCategory.toLowerCase()));
        });

        // Ocultar todas las vistas modulares
        const views = [
            "view-panel-summary",
            "view-panel-catalog",
            "view-panel-kardex",
            "view-panel-warehouse-map",
            "view-panel-serials",
            "view-panel-labels",
            "view-panel-scanner",
            "view-panel-alerts",
            "view-panel-reports",
            "view-panel-users"
        ];

        views.forEach(v => {
            const el = document.getElementById(v);
            if (el) el.style.display = "none";
        });

        // Mostrar la vista seleccionada exclusivamente
        if (viewName === "summary") {
            const el = document.getElementById("view-panel-summary");
            if (el) el.style.display = "block";
            this.updateSummaryData();
            if (window.statsManager) window.statsManager.renderCharts();
        } else if (viewName === "catalog") {
            const el = document.getElementById("view-panel-catalog");
            if (el) el.style.display = "block";
            if (param) this.activeCategory = param;
            this.renderProductsTable();
        } else if (viewName === "kardex") {
            const el = document.getElementById("view-panel-kardex");
            if (el) el.style.display = "block";
            this.renderKardexTable();
        } else if (viewName === "warehouse-map") {
            const el = document.getElementById("view-panel-warehouse-map");
            if (el) el.style.display = "block";
            if (window.warehouseMap) window.warehouseMap.render();
        } else if (viewName === "serials") {
            const el = document.getElementById("view-panel-serials");
            if (el) el.style.display = "block";
            if (window.serialsManager) window.serialsManager.render();
        } else if (viewName === "labels") {
            const el = document.getElementById("view-panel-labels");
            if (el) el.style.display = "block";
            if (window.labelsManager) window.labelsManager.openPrintModal();
        } else if (viewName === "scanner") {
            const el = document.getElementById("view-panel-scanner");
            if (el) el.style.display = "block";
            window.scanner.startCamera();
        } else if (viewName === "alerts") {
            const el = document.getElementById("view-panel-alerts");
            if (el) el.style.display = "block";
            this.renderAlertsView();
        } else if (viewName === "reports") {
            const el = document.getElementById("view-panel-reports");
            if (el) el.style.display = "block";
            this.renderReportsView();
        } else if (viewName === "users") {
            const el = document.getElementById("view-panel-users");
            if (el) el.style.display = "block";
            this.renderUsersTable();
        }

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    filterByCategory(catCode) {
        this.activeCategory = catCode;
        this.navigate("catalog", catCode);
        document.querySelectorAll(".category-chip-btn").forEach(btn => {
            btn.classList.toggle("active", btn.getAttribute("data-cat") === catCode);
        });
    }

    filterByWeight(range) {
        this.activeWeight = range;
        this.renderProductsTable();
    }

    handleSearch(query) {
        this.activeSearch = query;
        this.renderProductsTable();
    }

    updateSummaryData() {
        const products = window.inventoryManager.getAll();
        const activeAlerts = window.alertManager.getActiveAlerts().length;

        const elSkus = document.getElementById("dash-kpi-skus");
        const elMoves = document.getElementById("dash-kpi-moves");
        const elAlertCount = document.getElementById("summary-alert-count-badge");

        if (elSkus) elSkus.textContent = products.length;
        if (elMoves) elMoves.textContent = this.movements.length;
        if (elAlertCount) elAlertCount.textContent = `${activeAlerts} Alertas Activas`;

        // Render mini alertas en el resumen
        const alertListEl = document.getElementById("summary-mini-alerts");
        if (alertListEl) {
            const alerts = window.alertManager.getActiveAlerts();
            alertListEl.innerHTML = alerts.map(a => `
                <div style="display: flex; align-items: center; justify-content: space-between; padding: 0.75rem 1rem; background: var(--bg-surface-hover); border-radius: 10px; margin-bottom: 0.5rem; border-left: 4px solid ${a.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b'};">
                    <div>
                        <strong style="font-size: 0.85rem; color: var(--text-main);">${a.title}</strong>
                        <div style="font-size: 0.75rem; color: var(--text-muted);">SKU: ${a.sku} • ${a.timestamp}</div>
                    </div>
                    <button class="btn-logout btn-animated" style="font-size: 0.75rem; padding: 0.3rem 0.65rem;" onclick="window.app.navigate('alerts')">Ver Alerta</button>
                </div>
            `).join("");
        }
    }

    renderProductsTable() {
        const tbody = document.getElementById("products-table-body");
        const countLabel = document.getElementById("table-count-label");
        if (!tbody) return;

        const filtered = window.inventoryManager.filterProducts({
            search: this.activeSearch,
            category: this.activeCategory,
            weightRange: this.activeWeight
        });

        if (countLabel) {
            countLabel.textContent = `Mostrando ${filtered.length} de ${window.inventoryManager.getAll().length} artículos`;
        }

        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
                        No se encontraron productos registrados en esta categoría o filtro.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtered.map(p => {
            let statusBadge = `<span class="badge-status badge-in-stock">En Stock (${p.stockCurrent})</span>`;
            if (p.status === "OUT_OF_STOCK") {
                statusBadge = `<span class="badge-status badge-out-of-stock">Agotado (0 uds)</span>`;
            } else if (p.status === "LOW_STOCK") {
                statusBadge = `<span class="badge-status badge-low-stock">Stock Crítico (${p.stockCurrent})</span>`;
            }

            const totalVal = (p.unitPrice * p.stockCurrent).toLocaleString('es-PE', { minimumFractionDigits: 2 });
            const totalKg = (p.unitWeightKg * p.stockCurrent).toFixed(1);
            const locationCode = p.locationCode || `${p.section || 'SEC-A'} • ${p.rack || 'EST-01'} • ${p.shelfLevel || 'NIV-1'}`;

            return `
                <tr>
                    <td>
                        <div class="product-row-info">
                            <img src="${p.imageUrl}" alt="${p.name}" class="product-thumb" onerror="this.src='https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=100&auto=format&fit=crop&q=80'">
                            <div>
                                <div style="font-weight: 800; color: var(--text-main); font-size: 0.9rem;">${p.name}</div>
                                <div class="sku-code-pill">${p.sku} • Barra: ${p.barcode} • Marca: ${p.brand || 'Tech'}</div>
                            </div>
                        </div>
                    </td>
                    <td><strong style="font-size: 0.825rem; color: var(--text-muted);">${p.category}</strong></td>
                    <td>
                        <span class="location-tag-pill">📍 ${locationCode}</span>
                        <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 3px;">${p.sectionName || 'Sección General'}</div>
                    </td>
                    <td>
                        <div style="font-weight: 700; color: var(--text-main);">${p.unitWeightKg} kg</div>
                        <div style="font-size: 0.725rem; color: var(--text-muted);">Total: ${totalKg} kg</div>
                    </td>
                    <td style="font-weight: 600;">S/. ${p.unitPrice.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                    <td style="font-weight: 800; color: #0077b6;">S/. ${totalVal}</td>
                    <td>${statusBadge}</td>
                    <td style="text-align: right;">
                        <div style="display: flex; gap: 0.35rem; justify-content: flex-end;">
                            <button class="btn-primary-action btn-animated" style="padding: 0.35rem 0.55rem; font-size: 0.725rem;" onclick="window.labelsManager.openPrintModal('${p.id}')" title="Imprimir Etiqueta Térmica con Código de Barras y QR">
                                🏷️
                            </button>
                            <button class="btn-primary-action btn-animated" style="padding: 0.35rem 0.55rem; font-size: 0.725rem; background: #0284c7;" onclick="window.app.openEditProductModal('${p.id}')" title="Editar Información del Producto">
                                ✏️
                            </button>
                            <button class="btn-login-submit btn-animated" style="width: auto; margin-top: 0; padding: 0.35rem 0.7rem; font-size: 0.725rem;" onclick="window.scanner.openScanResultModal(window.inventoryManager.getById('${p.id}'))" title="Operación Entrada / Salida">
                                Operar
                            </button>
                            <button class="btn-logout btn-animated" style="padding: 0.35rem 0.55rem; font-size: 0.725rem; color: #ef4444; border-color: rgba(239, 68, 68, 0.3);" onclick="window.app.deleteProduct('${p.id}')" title="Eliminar Producto del Catálogo">
                                🗑️
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join("");
    }

    populateKardexProductSelect() {
        const select = document.getElementById("kardex-product-select");
        if (!select) return;
        const products = window.inventoryManager ? window.inventoryManager.getAll() : [];
        const currentVal = select.value || "ALL";

        let html = '<option value="ALL">📦 Kardex Consolidado (Todos los Productos)</option>';
        products.forEach(p => {
            html += `<option value="${p.id}">${p.sku} - ${p.name} (Stock: ${p.stockCurrent})</option>`;
        });
        select.innerHTML = html;
        select.value = currentVal;
    }

    handleKardexProductChange(productId) {
        if (window.kardexManager) {
            window.kardexManager.selectedProductId = productId;
            this.renderKardexTable();
        }
    }

    handleKardexTypeChange(type) {
        if (window.kardexManager) {
            window.kardexManager.filterType = type;
            this.renderKardexTable();
        }
    }

    handleKardexSearch(query) {
        if (window.kardexManager) {
            window.kardexManager.searchQuery = query;
            this.renderKardexTable();
        }
    }

    renderKardexTable() {
        this.populateKardexProductSelect();

        const tbody = document.getElementById("kardex-table-body");
        if (!tbody || !window.kardexManager) return;

        const filtered = window.kardexManager.getFilteredMovements();
        const summary = window.kardexManager.getProductKardexSummary(window.kardexManager.selectedProductId);

        // Actualizar KPIs de Kardex
        const inValEl = document.getElementById("kardex-kpi-in-val");
        const inQtyEl = document.getElementById("kardex-kpi-in-qty");
        const outValEl = document.getElementById("kardex-kpi-out-val");
        const outQtyEl = document.getElementById("kardex-kpi-out-qty");
        const stockQtyEl = document.getElementById("kardex-kpi-stock-qty");
        const stockWeightEl = document.getElementById("kardex-kpi-stock-weight");
        const totalValEl = document.getElementById("kardex-kpi-total-val");
        const avgCostEl = document.getElementById("kardex-kpi-avg-cost");
        const countBadge = document.getElementById("kardex-records-count");
        const subtitleEl = document.getElementById("kardex-card-subtitle");

        if (summary) {
            if (inValEl) inValEl.textContent = `S/. ${summary.totalInVal.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
            if (inQtyEl) inQtyEl.textContent = `${summary.totalInQty} unidades ingresadas`;
            if (outValEl) outValEl.textContent = `S/. ${summary.totalOutVal.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
            if (outQtyEl) outQtyEl.textContent = `${summary.totalOutQty} unidades despachadas`;
            if (stockQtyEl) stockQtyEl.textContent = `${summary.currentStock} uds`;
            if (stockWeightEl) stockWeightEl.textContent = `${summary.currentWeightKg.toFixed(1)} kg en existencias`;
            if (totalValEl) totalValEl.textContent = `S/. ${summary.currentVal.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
            if (avgCostEl) avgCostEl.textContent = `Costo Unitario: S/. ${summary.avgUnitCost.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        }

        if (countBadge) countBadge.textContent = `${filtered.length} Movimientos Registrados`;
        if (subtitleEl && summary) {
            subtitleEl.textContent = summary.isConsolidated 
                ? "Mostrando movimientos de todos los productos tecnológicos • Valorado en Soles (S/.)"
                : `Kardex Individual: [${summary.sku}] ${summary.title} • Stock: ${summary.currentStock} uds`;
        }

        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="14" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
                        No hay movimientos registrados para el filtro seleccionado.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtered.map(m => {
            const isEntry = m.type === "INBOUND";
            const isAdjustment = m.type === "ADJUSTMENT";
            
            let opBadgeClass = "kardex-badge-in";
            let opIcon = "+";
            if (m.type === "OUTBOUND") {
                opBadgeClass = "kardex-badge-out";
                opIcon = "-";
            } else if (isAdjustment) {
                opBadgeClass = "kardex-badge-adj";
                opIcon = "~";
            }

            const inQtyStr = m.inQty > 0 ? `${m.inQty}` : "-";
            const inCostStr = m.inCostUnit > 0 ? `S/. ${m.inCostUnit.toLocaleString('es-PE', { minimumFractionDigits: 2 })}` : "-";
            const inTotalStr = m.inTotalCost > 0 ? `S/. ${m.inTotalCost.toLocaleString('es-PE', { minimumFractionDigits: 2 })}` : "-";

            const outQtyStr = m.outQty > 0 ? `${m.outQty}` : "-";
            const outCostStr = m.outCostUnit > 0 ? `S/. ${m.outCostUnit.toLocaleString('es-PE', { minimumFractionDigits: 2 })}` : "-";
            const outTotalStr = m.outTotalCost > 0 ? `S/. ${m.outTotalCost.toLocaleString('es-PE', { minimumFractionDigits: 2 })}` : "-";

            const balQtyStr = `${m.balanceQty} uds`;
            const balAvgStr = `S/. ${(m.balanceCostAvg || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
            const balTotalStr = `S/. ${(m.balanceTotalValue || 0).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;

            return `
                <tr>
                    <td>
                        <div style="font-family: var(--font-mono); font-size: 0.775rem; font-weight: 700;">${m.date.slice(0, 10)}</div>
                        <div style="color: var(--text-muted); font-size: 0.7rem;">${m.date.slice(11, 19)}</div>
                    </td>
                    <td>
                        <span class="kardex-badge-op ${opBadgeClass}">${opIcon} ${m.operationLabel}</span>
                    </td>
                    <td>
                        <div style="font-family: var(--font-mono); font-weight: 700; font-size: 0.8rem; color: var(--text-main);">${m.documentNumber}</div>
                        <div style="font-size: 0.7rem; color: var(--text-muted);">${m.documentType}</div>
                    </td>
                    <td>
                        <div style="font-weight: 800; font-size: 0.825rem; color: var(--text-main); max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${m.productName}">
                            ${m.productName}
                        </div>
                        <div class="sku-code-pill" style="font-size: 0.675rem;">${m.sku}</div>
                    </td>
                    <td class="td-in-highlight" style="text-align: center;">${inQtyStr}</td>
                    <td style="font-size: 0.775rem;">${inCostStr}</td>
                    <td class="td-in-highlight">${inTotalStr}</td>
                    <td class="td-out-highlight" style="text-align: center;">${outQtyStr}</td>
                    <td style="font-size: 0.775rem;">${outCostStr}</td>
                    <td class="td-out-highlight">${outTotalStr}</td>
                    <td class="td-bal-highlight" style="text-align: center;">${balQtyStr}</td>
                    <td style="font-size: 0.775rem; font-weight: 600;">${balAvgStr}</td>
                    <td class="td-bal-highlight">${balTotalStr}</td>
                    <td>
                        <div style="font-weight: 600; font-size: 0.8rem;">${m.operator}</div>
                        <div style="font-size: 0.7rem; color: var(--text-muted);">${m.originDestination || 'Almacén'}</div>
                    </td>
                </tr>
            `;
        }).join("");
    }

    openAddKardexModal() {
        const prodSelect = document.getElementById("kardex-modal-prod");
        if (!prodSelect) return;

        const products = window.inventoryManager.getAll();
        prodSelect.innerHTML = products.map(p => 
            `<option value="${p.id}">${p.sku} - ${p.name} (Stock: ${p.stockCurrent})</option>`
        ).join("");

        if (window.kardexManager.selectedProductId !== "ALL") {
            prodSelect.value = window.kardexManager.selectedProductId;
        }

        this.updateKardexModalProductDetails(prodSelect.value);
        this.openModal("add-kardex-modal");
    }

    updateKardexModalProductDetails(productId) {
        const prod = window.inventoryManager.getById(productId);
        if (!prod) return;

        const costInput = document.getElementById("kardex-modal-cost");
        if (costInput) costInput.value = prod.unitPrice.toFixed(2);

        this.calculateKardexModalTotals();
    }

    handleKardexModalTypeChange(type) {
        const submitBtn = document.getElementById("btn-kardex-submit");
        if (submitBtn) {
            if (type === "OUTBOUND") {
                submitBtn.style.background = "#dc2626";
                submitBtn.textContent = "Registrar Salida / Despacho";
            } else if (type === "INBOUND") {
                submitBtn.style.background = "#16a34a";
                submitBtn.textContent = "Registrar Entrada / Compra";
            } else {
                submitBtn.style.background = "#f59e0b";
                submitBtn.textContent = "Registrar Ajuste";
            }
        }
        this.calculateKardexModalTotals();
    }

    calculateKardexModalTotals() {
        const prodId = document.getElementById("kardex-modal-prod")?.value;
        const prod = window.inventoryManager.getById(prodId);
        if (!prod) return;

        const qty = parseInt(document.getElementById("kardex-modal-qty")?.value || 1, 10);
        const cost = parseFloat(document.getElementById("kardex-modal-cost")?.value || prod.unitPrice);
        const type = document.getElementById("kardex-modal-type")?.value || "INBOUND";

        const curStockEl = document.getElementById("kardex-modal-preview-current-stock");
        const resStockEl = document.getElementById("kardex-modal-preview-result-stock");
        const totalValEl = document.getElementById("kardex-modal-preview-total-val");
        const totalKgEl = document.getElementById("kardex-modal-preview-total-kg");

        let resulting = prod.stockCurrent;
        if (type === "INBOUND") resulting = prod.stockCurrent + qty;
        else if (type === "OUTBOUND") resulting = Math.max(0, prod.stockCurrent - qty);
        else resulting = qty;

        if (curStockEl) curStockEl.textContent = `${prod.stockCurrent} unidades`;
        if (resStockEl) {
            resStockEl.textContent = `${resulting} unidades`;
            resStockEl.style.color = resulting <= prod.stockMin ? '#dc2626' : '#0077b6';
        }
        if (totalValEl) totalValEl.textContent = `S/. ${(qty * cost).toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        if (totalKgEl) totalKgEl.textContent = `${(qty * prod.unitWeightKg).toFixed(2)} kg`;
    }

    saveNewKardexMovement() {
        try {
            const productId = document.getElementById("kardex-modal-prod").value;
            const type = document.getElementById("kardex-modal-type").value;
            const operationType = document.getElementById("kardex-modal-op-type").value;
            const documentType = document.getElementById("kardex-modal-doc-type").value;
            const documentNumber = document.getElementById("kardex-modal-doc-num").value.trim();
            const quantity = parseInt(document.getElementById("kardex-modal-qty").value, 10);
            const unitCost = parseFloat(document.getElementById("kardex-modal-cost").value);
            const originDestination = document.getElementById("kardex-modal-dest").value.trim();
            const operator = document.getElementById("kardex-modal-operator").value.trim();
            const notes = document.getElementById("kardex-modal-notes").value.trim();

            if (!documentNumber) {
                alert("Por favor ingrese el número de Guía o Comprobante.");
                return;
            }

            const mov = window.kardexManager.registerMovement({
                productId,
                type,
                operationType,
                documentType,
                documentNumber,
                quantity,
                unitCost,
                operator,
                originDestination,
                notes
            });

            this.closeModal("add-kardex-modal");
            this.renderKardexTable();
            this.renderProductsTable();
            this.updateSummaryData();
            this.showToast(`✅ Movimiento Kardex registrado: ${mov.documentNumber}`);
        } catch (err) {
            alert(err.message || "Error al registrar en Kardex");
        }
    }

    renderAlertsView() {
        const container = document.getElementById("alerts-view-list");
        if (!container) return;

        const alerts = window.alertManager.getActiveAlerts();
        if (alerts.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 3rem; color: #16a34a;">
                    <h3>¡Todo en Orden!</h3>
                    <p style="color: var(--text-muted); font-size: 0.9rem;">No hay alertas pendientes de stock ni excesos de peso.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = alerts.map(a => `
            <div style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 16px; padding: 1.25rem 1.5rem; margin-bottom: 1rem; display: flex; align-items: center; justify-content: space-between; border-left: 5px solid ${a.severity === 'CRITICAL' ? '#ef4444' : '#f59e0b'}; box-shadow: var(--shadow-card);">
                <div>
                    <h4 style="font-size: 1.05rem; font-weight: 800; color: var(--text-main); margin-bottom: 0.25rem;">${a.title}</h4>
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.4rem;">${a.message}</p>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">SKU: <span class="sku-code-pill">${a.sku}</span> • ${a.timestamp}</div>
                </div>
                <button class="btn-login-submit btn-animated" style="width: auto; margin-top: 0; padding: 0.5rem 1.15rem; font-size: 0.8rem;" onclick="window.app.resolveAlert('${a.id}')">
                    Marcar Atendida
                </button>
            </div>
        `).join("");
    }

    resolveAlert(id) {
        window.alertManager.resolveAlert(id);
        this.renderAlertsView();
        this.showToast("Alerta resuelta.");
    }

    renderReportsView() {
        const products = window.inventoryManager.getAll();
        const reportTable = document.getElementById("reports-summary-table");
        if (!reportTable) return;

        let totalVal = 0;
        let totalKg = 0;

        products.forEach(p => {
            totalVal += p.stockCurrent * p.unitPrice;
            totalKg += p.stockCurrent * p.unitWeightKg;
        });

        const elVal = document.getElementById("report-total-val");
        const elKg = document.getElementById("report-total-kg");
        if (elVal) elVal.textContent = `S/. ${totalVal.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`;
        if (elKg) elKg.textContent = `${(totalKg / 1000).toFixed(2)} Ton (${totalKg.toLocaleString('es-PE')} kg)`;

        reportTable.innerHTML = products.map(p => `
            <tr>
                <td><strong>${p.sku}</strong></td>
                <td>${p.name}</td>
                <td>${p.category}</td>
                <td>${p.stockCurrent} uds</td>
                <td>${p.unitWeightKg} kg</td>
                <td>S/. ${p.unitPrice.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
                <td style="font-weight: 800; color: #0077b6;">S/. ${(p.stockCurrent * p.unitPrice).toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
            </tr>
        `).join("");
    }

    saveUsersToStorage() {
        localStorage.setItem("croll_users_list", JSON.stringify(this.usersList));
    }

    renderUsersTable() {
        const tbody = document.getElementById("users-table-body");
        if (!tbody) return;

        tbody.innerHTML = this.usersList.map(u => `
            <tr>
                <td><strong>#${u.id}</strong></td>
                <td><span class="sku-code-pill">${u.username}</span></td>
                <td><strong>${u.name}</strong></td>
                <td><span class="badge-status badge-in-stock" style="font-weight: 800;">${u.role}</span></td>
                <td>
                    <span class="badge-status ${u.status === 'ACTIVO' ? 'badge-in-stock' : 'badge-out-stock'}">
                        ${u.status === 'ACTIVO' ? '🟢 ACTIVO' : '🔴 INACTIVO'}
                    </span>
                </td>
                <td style="text-align: right;">
                    <div style="display: flex; gap: 0.35rem; justify-content: flex-end;">
                        <button class="btn-primary-action btn-animated" style="padding: 0.35rem 0.65rem; font-size: 0.75rem;" onclick="window.app.openEditUserModal(${u.id})" title="Editar Usuario">
                            ✏️ Editar
                        </button>
                        ${u.username !== 'admin' ? `
                            <button class="btn-logout btn-animated" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; color: #ef4444; border-color: rgba(239, 68, 68, 0.3);" onclick="window.app.deleteUser(${u.id})" title="Eliminar Usuario">
                                🗑️
                            </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `).join("");
    }

    openAddUserModal() {
        this.editingUserId = null;
        document.getElementById("user-modal-title").textContent = "Registrar Nuevo Usuario";
        document.getElementById("btn-save-user-submit").textContent = "Guardar Usuario";
        document.getElementById("user-crud-id").value = "";
        document.getElementById("user-crud-username").value = "";
        document.getElementById("user-crud-password").value = "";
        document.getElementById("user-crud-name").value = "";
        document.getElementById("user-crud-role").value = "OPERADOR";
        document.getElementById("user-crud-status").value = "ACTIVO";
        this.openModal("user-crud-modal");
    }

    openEditUserModal(userId) {
        const u = this.usersList.find(x => x.id === userId);
        if (!u) return;

        this.editingUserId = userId;
        document.getElementById("user-modal-title").textContent = `Editar Usuario: ${u.username}`;
        document.getElementById("btn-save-user-submit").textContent = "Actualizar Usuario";
        document.getElementById("user-crud-id").value = u.id;
        document.getElementById("user-crud-username").value = u.username;
        document.getElementById("user-crud-password").value = u.password || "";
        document.getElementById("user-crud-name").value = u.name;
        document.getElementById("user-crud-role").value = u.role;
        document.getElementById("user-crud-status").value = u.status;
        this.openModal("user-crud-modal");
    }

    saveUser() {
        const username = document.getElementById("user-crud-username").value.trim();
        const name = document.getElementById("user-crud-name").value.trim();
        const role = document.getElementById("user-crud-role").value;
        const status = document.getElementById("user-crud-status").value;
        const password = document.getElementById("user-crud-password").value;

        if (!username || !name) {
            this.showToast("Complete todos los campos obligatorios.", "error");
            return;
        }

        if (this.editingUserId) {
            const u = this.usersList.find(x => x.id === this.editingUserId);
            if (u) {
                u.username = username;
                u.name = name;
                u.role = role;
                u.status = status;
                if (password) u.password = password;
                this.showToast(`✅ Usuario '${username}' actualizado correctamente.`);
            }
        } else {
            const maxId = this.usersList.reduce((m, x) => Math.max(m, x.id || 0), 0);
            const newUser = {
                id: maxId + 1,
                username,
                name,
                role,
                status,
                password: password || "123456"
            };
            this.usersList.push(newUser);
            this.showToast(`✅ Usuario '${username}' registrado con éxito.`);
        }

        this.saveUsersToStorage();
        this.closeModal("user-crud-modal");
        this.renderUsersTable();
    }

    deleteUser(userId) {
        const u = this.usersList.find(x => x.id === userId);
        if (!u) return;

        if (u.username === "admin") {
            this.showToast("No se puede eliminar el usuario administrador principal.", "error");
            return;
        }

        if (confirm(`¿Está seguro de eliminar al usuario '${u.name}' (${u.username})?`)) {
            this.usersList = this.usersList.filter(x => x.id !== userId);
            this.saveUsersToStorage();
            this.renderUsersTable();
            this.showToast(`🗑️ Usuario '${u.username}' eliminado.`);
        }
    }

    executeStockOperation(type) {
        const barcode = document.getElementById("scan-target-barcode").value;
        const qty = parseInt(document.getElementById("scan-qty-input").value) || 1;
        const guide = document.getElementById("scan-guide-input").value || "OP-CROLL";
        const prod = window.inventoryManager.getByBarcodeOrSku(barcode);

        if (!prod) return;

        if (type === "OUTBOUND" && prod.stockCurrent < qty) {
            this.showToast(`Stock insuficiente. Disponible: ${prod.stockCurrent}, Solicitado: ${qty}`, "error");
            window.scanner.playBeep(false);
            return;
        }

        const delta = type === "INBOUND" ? qty : -qty;
        const result = window.inventoryManager.updateStock(barcode, delta);

        if (result) {
            window.scanner.playBeep(true);

            this.movements.unshift({
                type: type,
                sku: prod.sku,
                productName: prod.name,
                quantity: qty,
                unitWeight: prod.unitWeightKg,
                totalWeight: prod.unitWeightKg * qty,
                guide: guide,
                operator: "Administrador Croll",
                time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            });

            if (result.resultingStock === 0) {
                window.alertManager.addAlert({
                    sku: prod.sku,
                    productName: prod.name,
                    type: "STOCK_OUT",
                    severity: "CRITICAL",
                    title: `¡STOCK AGOTADO! (${prod.name})`,
                    message: `El producto quedó en 0 unidades tras despacho.`
                });
            }

            this.closeModal("scan-action-modal");
            this.renderProductsTable();
            this.renderKardexTable();
            this.updateSummaryData();

            const opName = type === "INBOUND" ? "Entrada (Stock-In)" : "Salida (Despacho)";
            this.showToast(`${opName} de ${qty} uds registrada.`);
        }
    }

    bindModalEvents() {
        document.querySelectorAll(".modal-overlay").forEach(overlay => {
            overlay.addEventListener("click", (e) => {
                if (e.target === overlay) {
                    overlay.classList.remove("active");
                }
            });
        });

        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape") {
                document.querySelectorAll(".modal-overlay.active").forEach(m => m.classList.remove("active"));
            }
        });
    }

    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add("active");
            modal.scrollTop = 0;
            const contentArea = modal.querySelector(".modal-content-area");
            if (contentArea) contentArea.scrollTop = 0;
        }
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.remove("active");
    }

    openAddProductModal(suggestedBarcode = "") {
        this.editingProductId = null;
        const modal = document.getElementById("add-product-modal");
        if (modal) {
            const titleEl = document.getElementById("product-modal-title");
            if (titleEl) titleEl.textContent = "Registrar Nuevo Producto";
            
            const submitBtn = document.querySelector("#add-product-modal button[type='submit']");
            if (submitBtn) submitBtn.textContent = "Guardar Producto";

            document.getElementById("edit-prod-id").value = "";
            document.getElementById("new-prod-sku").value = "";
            document.getElementById("new-prod-name").value = "";
            document.getElementById("new-prod-price").value = "";
            document.getElementById("new-prod-weight").value = "";
            document.getElementById("new-prod-stock").value = "10";
            document.getElementById("new-prod-min").value = "3";
            document.getElementById("new-prod-image").value = "";

            const bInput = document.getElementById("new-prod-barcode");
            if (bInput) bInput.value = suggestedBarcode || Math.floor(100000000000 + Math.random() * 900000000000).toString();

            this.updateNewProductLocationPreview();
            this.openModal("add-product-modal");
        }
    }

    openEditProductModal(productId) {
        const prod = window.inventoryManager.getById(productId);
        if (!prod) return;

        this.editingProductId = productId;
        const modal = document.getElementById("add-product-modal");
        if (modal) {
            const titleEl = document.getElementById("product-modal-title");
            if (titleEl) titleEl.textContent = `Editar Producto: ${prod.sku}`;

            const submitBtn = document.querySelector("#add-product-modal button[type='submit']");
            if (submitBtn) submitBtn.textContent = "Actualizar Producto";

            document.getElementById("edit-prod-id").value = prod.id;
            document.getElementById("new-prod-sku").value = prod.sku;
            document.getElementById("new-prod-barcode").value = prod.barcode;
            document.getElementById("new-prod-name").value = prod.name;
            document.getElementById("new-prod-category").value = prod.category;
            document.getElementById("new-prod-section").value = prod.section || "SEC-A";
            document.getElementById("new-prod-rack").value = prod.rack || "EST-01";
            document.getElementById("new-prod-level").value = prod.shelfLevel || "NIV-1";
            document.getElementById("new-prod-weight").value = prod.unitWeightKg;
            document.getElementById("new-prod-price").value = prod.unitPrice;
            document.getElementById("new-prod-stock").value = prod.stockCurrent;
            document.getElementById("new-prod-min").value = prod.stockMin;
            document.getElementById("new-prod-image").value = prod.imageUrl || "";

            this.updateNewProductLocationPreview();
            this.openModal("add-product-modal");
        }
    }

    updateNewProductLocationPreview() {
        const section = document.getElementById("new-prod-section")?.value || "SEC-A";
        const rack = document.getElementById("new-prod-rack")?.value || "EST-01";
        const level = document.getElementById("new-prod-level")?.value || "NIV-1";
        const previewEl = document.getElementById("new-prod-loc-preview");
        if (previewEl) {
            previewEl.textContent = `📍 ${section} • ${rack} • ${level}`;
        }
    }

    saveProduct() {
        const form = document.getElementById("new-product-form");
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const section = document.getElementById("new-prod-section")?.value || "SEC-A";
        const rack = document.getElementById("new-prod-rack")?.value || "EST-01";
        const shelfLevel = document.getElementById("new-prod-level")?.value || "NIV-1";

        const prodData = {
            sku: document.getElementById("new-prod-sku").value,
            barcode: document.getElementById("new-prod-barcode").value,
            name: document.getElementById("new-prod-name").value,
            category: document.getElementById("new-prod-category").value,
            section: section,
            rack: rack,
            shelfLevel: shelfLevel,
            unitWeightKg: document.getElementById("new-prod-weight").value,
            unitPrice: document.getElementById("new-prod-price").value,
            stockCurrent: document.getElementById("new-prod-stock").value,
            stockMin: document.getElementById("new-prod-min").value,
            imageUrl: document.getElementById("new-prod-image").value
        };

        if (this.editingProductId) {
            const updated = window.inventoryManager.updateProduct(this.editingProductId, prodData);
            this.showToast(`✅ Producto '${updated.name}' actualizado.`);
        } else {
            const newProd = window.inventoryManager.addProduct(prodData);
            this.showToast(`✅ Producto agregado con ubicación: ${newProd.locationCode}`);
        }

        this.closeModal("add-product-modal");
        form.reset();
        this.renderProductsTable();
        this.renderKardexTable();
        this.updateSummaryData();
        if (window.warehouseMap) window.warehouseMap.render();
    }

    deleteProduct(productId) {
        const prod = window.inventoryManager.getById(productId);
        if (!prod) return;

        if (confirm(`¿Está seguro de eliminar el producto '${prod.name}' (${prod.sku}) del catálogo de inventario?`)) {
            window.inventoryManager.deleteProduct(productId);
            this.renderProductsTable();
            this.renderKardexTable();
            this.updateSummaryData();
            if (window.warehouseMap) window.warehouseMap.render();
            this.showToast(`🗑️ Producto '${prod.name}' eliminado.`);
        }
    }

    showToast(message, type = "info") {
        const container = document.getElementById("toast-container");
        if (!container) return;

        const toast = document.createElement("div");
        toast.className = "toast-item";
        if (type === "error") toast.style.borderLeftColor = "#ef4444";
        toast.textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 250);
        }, 3000);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.app = new CrollApp();
    window.app.init();
});

