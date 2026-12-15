/**
 * INVENTARIOS CROLL S.A. - CONTROLADOR PRINCIPAL & ENRUTADOR MODULAR (v1.2.0)
 * Seguridad OWASP: Autenticación server-side (PBKDF2 + HMAC-JWT), RBAC estricto y anti-XSS.
 */

window.escapeHtml = function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
};

window.sanitizeImageUrl = function sanitizeImageUrl(url) {
    const fallback = "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80";
    if (!url || typeof url !== "string") return fallback;
    const clean = url.trim();
    if (/^https:\/\/[^\s<>"']+$/i.test(clean) && !/\.php(\?|$)/i.test(clean)) return clean;
    if (/^assets\/[A-Za-z0-9_.\-/]+\.(jpg|jpeg|png|webp|svg)$/i.test(clean) && !clean.includes("..")) return clean;
    return fallback;
};

window.crollFetch = async function crollFetch(url, options = {}) {
    const token = sessionStorage.getItem("croll_session_token");
    const headers = Object.assign({}, options.headers || {});
    if (token) headers["Authorization"] = `Bearer ${token}`;
    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }
    const resp = await fetch(url, Object.assign({}, options, { headers }));
    if (resp.status === 401 && window.app && window.app.isAuthenticated) {
        window.app.handleLogout("Sesión expirada por seguridad. Inicie sesión nuevamente.");
    }
    return resp;
};

class CrollApp {
    constructor() {
        // Purgar claves heredadas inseguras de localStorage (cero credenciales en cliente)
        try {
            localStorage.removeItem("croll_users_list");
            localStorage.removeItem("croll_auth_user_obj");
            localStorage.removeItem("croll_auth_user");
        } catch (e) {}

        this.usersList = [];
        this.authToken = sessionStorage.getItem("croll_session_token") || null;
        this.currentUser = null;
        const savedSessionUser = sessionStorage.getItem("croll_session_user");
        if (savedSessionUser && this.authToken) {
            try {
                const parsed = JSON.parse(savedSessionUser);
                if (parsed && parsed.username && parsed.role) {
                    this.currentUser = parsed;
                }
            } catch (e) {
                this.currentUser = null;
            }
        }
        this.isAuthenticated = Boolean(this.currentUser && this.authToken);

        this.currentTheme = localStorage.getItem("croll_theme") || "light";
        this.currentView = "summary";
        this.activeCategory = "ALL";
        this.activeWeight = "ALL";
        this.activeSearch = "";
        this.lowStockOnly = false;
        this.catalogViewMode = "grid"; // 'grid' | 'list'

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
    }

    init() {
        this.applyTheme(this.currentTheme);
        this.mountIcons();
        this.updateLiveDate();
        setInterval(() => this.updateLiveDate(), 60000);

        if (this.isAuthenticated) {
            this.showDashboard();
        } else {
            this.showLogin();
        }

        this.bindModalEvents();
        this.bindKeyboardShortcuts();
        if (window.scanner) window.scanner.init();
    }

    mountIcons() {
        if (window.CrollIcons && typeof window.CrollIcons.mountAll === "function") {
            window.CrollIcons.mountAll(document);
        }
    }

    bindKeyboardShortcuts() {
        document.addEventListener("keydown", (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
                if (!this.isAuthenticated) return;
                e.preventDefault();
                const input = document.getElementById("global-search-input");
                if (input) {
                    input.focus();
                    input.select();
                }
            }
        });
    }

    updateLiveDate() {
        const now = new Date();
        const dateEl = document.getElementById("live-date-text");
        if (dateEl) {
            const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
            const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
            const h = now.getHours();
            const m = String(now.getMinutes()).padStart(2, "0");
            const ampm = h >= 12 ? "PM" : "AM";
            const h12 = h % 12 || 12;
            dateEl.textContent = `${dias[now.getDay()]}, ${now.getDate()} ${meses[now.getMonth()]} • ${h12}:${m} ${ampm}`;
        }

        const greetEl = document.getElementById("topbar-user-greeting");
        if (greetEl) {
            const hour = now.getHours();
            greetEl.textContent = hour < 12 ? "Buen día" : (hour < 19 ? "Buenas tardes" : "Buenas noches");
        }
    }

    updateUserProfileUI() {
        const name = this.currentUser?.name || "Administrador";
        const firstName = name.split(" ")[0];
        const initials = name
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map(w => w[0].toUpperCase())
            .join("") || "AD";

        const elName = document.getElementById("topbar-user-name");
        const elInit = document.getElementById("topbar-user-initials");
        const elWelcome = document.getElementById("welcome-user-name");

        if (elName) elName.textContent = name;
        if (elInit) elInit.textContent = initials;
        if (elWelcome) elWelcome.textContent = firstName;
    }

    togglePasswordVisibility() {
        const input = document.getElementById("login-password");
        const iconSlot = document.getElementById("icon-pass-eye");
        if (!input) return;

        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        if (iconSlot && window.CrollIcons) {
            iconSlot.innerHTML = isHidden ? window.CrollIcons.eyeOff("", 17) : window.CrollIcons.eye("", 17);
        }
    }

    isAdmin() {
        return Boolean(this.currentUser && this.currentUser.role === "ADMIN TOTAL");
    }

    canManageCatalog() {
        return Boolean(this.currentUser && ["ADMIN TOTAL", "GESTOR ALMACÉN"].includes(this.currentUser.role));
    }

    canMoveStock() {
        return Boolean(this.currentUser && ["ADMIN TOTAL", "GESTOR ALMACÉN", "OPERADOR"].includes(this.currentUser.role));
    }

    applyRolePermissions() {
        const usersNavBtn = document.querySelector(".sidebar-item[data-nav='users']");
        if (usersNavBtn) {
            usersNavBtn.style.display = this.isAdmin() ? "flex" : "none";
        }
        const topNewBtn = document.getElementById("topbar-new-btn");
        if (topNewBtn) {
            topNewBtn.style.display = this.canMoveStock() ? "inline-flex" : "none";
        }
        const greetEl = document.getElementById("topbar-user-greeting");
        if (greetEl && this.currentUser?.role) {
            greetEl.textContent = this.currentUser.role;
        }
    }

    async handleLogin() {
        const uInput = document.getElementById("login-username");
        const pInput = document.getElementById("login-password");
        const u = (uInput?.value || "").trim();
        const p = (pInput?.value || "");

        if (!u || !p) {
            this.showToast("Ingrese su usuario y contraseña.", "error");
            return;
        }

        const submitBtn = document.querySelector("#login-form button[type='submit']");
        if (submitBtn) submitBtn.disabled = true;

        try {
            const resp = await fetch("/api/v1/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: u, password: p })
            });
            const data = await resp.json().catch(() => ({}));

            if (resp.ok && data.success && data.token && data.user) {
                this.authToken = data.token;
                this.currentUser = {
                    id: data.user.id,
                    username: data.user.username,
                    name: data.user.name,
                    role: data.user.role
                };
                this.isAuthenticated = true;
                sessionStorage.setItem("croll_session_token", this.authToken);
                sessionStorage.setItem("croll_session_user", JSON.stringify(this.currentUser));
                if (uInput) uInput.value = "";
                if (pInput) pInput.value = "";
                this.showDashboard();
                this.showToast(`Bienvenido, ${this.currentUser.name} (${this.currentUser.role})`, "success");
            } else {
                const msg = data.error || (resp.status === 429
                    ? "Demasiados intentos fallidos. Acceso bloqueado temporalmente."
                    : "Usuario o contraseña incorrectos.");
                this.showToast(msg, "error");
                if (window.scanner) window.scanner.playBeep(false);
            }
        } catch (err) {
            this.showToast("No se pudo conectar con el servidor de autenticación.", "error");
            if (window.scanner) window.scanner.playBeep(false);
        } finally {
            if (submitBtn) submitBtn.disabled = false;
        }
    }

    handleLogout(customMsg = "Sesión finalizada correctamente.") {
        if (window.scanner) window.scanner.stopCamera(true);
        document.querySelectorAll(".modal-overlay.active").forEach(m => m.classList.remove("active"));

        this.isAuthenticated = false;
        this.currentUser = null;
        this.authToken = null;
        this.usersList = [];
        sessionStorage.removeItem("croll_session_token");
        sessionStorage.removeItem("croll_session_user");
        try {
            localStorage.removeItem("croll_users_list");
            localStorage.removeItem("croll_auth_user");
            localStorage.removeItem("croll_auth_user_obj");
        } catch (e) {}

        const uInput = document.getElementById("login-username");
        const pInput = document.getElementById("login-password");
        if (uInput) uInput.value = "";
        if (pInput) {
            pInput.value = "";
            pInput.type = "password";
        }
        const iconSlot = document.getElementById("icon-pass-eye");
        if (iconSlot && window.CrollIcons) {
            iconSlot.innerHTML = window.CrollIcons.eye("", 17);
        }

        this.showLogin();
        this.showToast(customMsg, "info");
    }

    showLogin() {
        const loginEl = document.getElementById("login-view");
        const dashEl = document.getElementById("dashboard-view");
        if (loginEl) loginEl.style.display = "flex";
        if (dashEl) dashEl.style.display = "none";
    }

    showDashboard() {
        const loginEl = document.getElementById("login-view");
        const dashEl = document.getElementById("dashboard-view");
        if (loginEl) loginEl.style.display = "none";
        if (dashEl) dashEl.style.display = "flex";
        this.updateUserProfileUI();
        this.applyRolePermissions();
        this.navigate("summary");
    }

    // Transición circular estilo video (View Transitions API)
    wipeTheme(originEl, applyFn) {
        const prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!originEl || !document.startViewTransition || prefersReduced) {
            applyFn();
            return;
        }

        const r = originEl.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const end = Math.hypot(
            Math.max(x, window.innerWidth - x),
            Math.max(y, window.innerHeight - y)
        );

        const transition = document.startViewTransition(() => {
            applyFn();
        });

        transition.ready.then(() => {
            document.documentElement.animate(
                {
                    clipPath: [
                        `circle(0px at ${x}px ${y}px)`,
                        `circle(${end}px at ${x}px ${y}px)`
                    ]
                },
                {
                    duration: 620,
                    easing: "cubic-bezier(.65, 0, .35, 1)",
                    pseudoElement: "::view-transition-new(root)"
                }
            );
        }).catch(() => {});
    }

    setTheme(theme, originEl = null) {
        if (theme === this.currentTheme) return;
        this.wipeTheme(originEl, () => {
            this.currentTheme = theme;
            this.applyTheme(theme);
            localStorage.setItem("croll_theme", theme);
            if (window.statsManager) {
                if (this.currentView === "summary") window.statsManager.renderCharts();
                if (this.currentView === "reports") window.statsManager.renderReportsChart();
            }
        });
    }

    toggleTheme(originEl = null) {
        const next = this.currentTheme === "light" ? "dark" : "light";
        this.setTheme(next, originEl);
    }

    applyTheme(theme) {
        document.documentElement.setAttribute("data-theme", theme);

        const btnLight = document.getElementById("btn-theme-light");
        const btnDark = document.getElementById("btn-theme-dark");
        if (btnLight) btnLight.classList.toggle("active", theme === "light");
        if (btnDark) btnDark.classList.toggle("active", theme === "dark");

        const loginIcon = document.getElementById("login-theme-icon");
        if (loginIcon && window.CrollIcons) {
            loginIcon.innerHTML = theme === "light"
                ? window.CrollIcons.moon("", 18)
                : window.CrollIcons.sun("", 18);
        }
    }

    renderTopbarContextTabs(viewName) {
        const container = document.getElementById("topbar-context-tabs");
        if (!container) return;

        let tabs = [
            { id: "summary", label: "Resumen" },
            { id: "kardex", label: "Actividad Kardex" },
            { id: "alerts", label: "Alertas" }
        ];

        if (["catalog", "serials", "labels"].includes(viewName)) {
            tabs = [
                { id: "catalog", label: "Catálogo" },
                { id: "serials", label: "Seriales" },
                { id: "labels", label: "Etiquetas" }
            ];
        } else if (["warehouse-map", "scanner"].includes(viewName)) {
            tabs = [
                { id: "warehouse-map", label: "Mapa 2D" },
                { id: "scanner", label: "Escáner Láser" },
                { id: "catalog", label: "Catálogo" }
            ];
        } else if (["reports", "users"].includes(viewName)) {
            tabs = [
                { id: "reports", label: "Reportes" },
                { id: "kardex", label: "Kardex" }
            ];
            if (this.isAdmin()) {
                tabs.push({ id: "users", label: "Usuarios" });
            }
        }

        container.innerHTML = tabs.map(t => `
            <button type="button" class="seg-tab-btn ${t.id === viewName ? 'active' : ''}" onclick="window.app.navigate('${t.id}')">
                ${t.label}
            </button>
        `).join("");

        // Actualizar texto contextual del botón "+ Nuevo"
        const newLabel = document.getElementById("topbar-new-label");
        if (newLabel) {
            if (viewName === "kardex") newLabel.textContent = "Movimiento";
            else if (viewName === "serials") newLabel.textContent = "Serial";
            else if (viewName === "users") newLabel.textContent = "Usuario";
            else newLabel.textContent = "Nuevo";
        }
    }

    handleContextualNew() {
        if (this.currentView === "kardex") this.openAddKardexModal();
        else if (this.currentView === "serials" && window.serialsManager) window.serialsManager.openRegisterModal();
        else if (this.currentView === "users") this.openAddUserModal();
        else this.openAddProductModal();
    }

    handleGlobalSearch(query) {
        this.activeSearch = query || "";
        const catSearch = document.getElementById("table-search-input");
        if (catSearch && catSearch.value !== this.activeSearch) {
            catSearch.value = this.activeSearch;
        }
        if (this.currentView !== "catalog" && this.activeSearch.trim().length > 0) {
            this.navigate("catalog");
        } else if (this.currentView === "catalog") {
            this.renderProductsTable();
        }
    }

    printCurrentView() {
        document.body.classList.remove("printing-labels-inline", "printing-labels-modal");
        window.print();
    }

    navigate(viewName, param = null) {
        if (!this.isAuthenticated) {
            this.showLogin();
            return;
        }
        if (viewName === "users" && !this.isAdmin()) {
            this.showToast("Acceso restringido: requiere rol ADMIN TOTAL (RBAC).", "error");
            viewName = "summary";
        }
        if (viewName !== "scanner" && window.scanner && window.scanner.isCameraActive) {
            window.scanner.stopCamera(true);
        }

        this.currentView = viewName;

        document.querySelectorAll(".sidebar-item").forEach(item => {
            const nav = item.getAttribute("data-nav");
            item.classList.toggle("active", nav === viewName);
        });

        this.renderTopbarContextTabs(viewName);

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
            if (window.labelsManager) window.labelsManager.initInlineView();
        } else if (viewName === "scanner") {
            const el = document.getElementById("view-panel-scanner");
            if (el) el.style.display = "block";
            if (window.scanner) window.scanner.syncCameraUI();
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

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    openLowStockCatalog() {
        this.activeCategory = "ALL";
        this.lowStockOnly = true;
        this.navigate("catalog");
    }

    filterByCategory(catCode) {
        this.activeCategory = catCode;
        this.navigate("catalog", catCode);
    }

    filterByWeight(range) {
        this.activeWeight = range;
        this.renderProductsTable();
    }

    handleSearch(query) {
        this.activeSearch = query;
        const globalInput = document.getElementById("global-search-input");
        if (globalInput && globalInput.value !== query) globalInput.value = query;
        this.renderProductsTable();
    }

    toggleLowStockFilter() {
        this.lowStockOnly = !this.lowStockOnly;
        this.renderProductsTable();
    }

    setCatalogViewMode(mode) {
        this.catalogViewMode = mode;
        const btnGrid = document.getElementById("btn-view-grid");
        const btnList = document.getElementById("btn-view-list");
        const gridBody = document.getElementById("products-grid-body");
        const listWrap = document.getElementById("products-list-wrapper");

        if (btnGrid) btnGrid.classList.toggle("active", mode === "grid");
        if (btnList) btnList.classList.toggle("active", mode === "list");
        if (gridBody) gridBody.style.display = mode === "grid" ? "grid" : "none";
        if (listWrap) listWrap.style.display = mode === "list" ? "block" : "none";
    }

    updateGlobalBadges(products, activeAlertsCount) {
        const lowCount = products.filter(p => p.status === "LOW_STOCK" || p.status === "OUT_OF_STOCK").length;

        const topAlert = document.getElementById("topbar-alert-count");
        const railAlert = document.getElementById("rail-alerts-badge");
        const railLow = document.getElementById("rail-lowstock-badge");

        if (topAlert) {
            topAlert.textContent = activeAlertsCount;
            topAlert.style.display = activeAlertsCount > 0 ? "inline-flex" : "none";
        }
        if (railAlert) {
            railAlert.textContent = activeAlertsCount;
            railAlert.style.display = activeAlertsCount > 0 ? "inline-flex" : "none";
        }
        if (railLow) {
            railLow.textContent = lowCount;
            railLow.style.display = lowCount > 0 ? "inline-flex" : "none";
        }
    }

    renderStockHealthGauge(pct) {
        const svg = document.getElementById("stock-health-gauge-svg");
        if (!svg) return;

        const totalTicks = 44;
        const activeTicks = Math.round((Math.max(0, Math.min(100, pct)) / 100) * totalTicks);
        const cx = 130;
        const cy = 136;
        const rInner = 82;
        const rOuter = 112;

        let lines = "";
        for (let i = 0; i < totalTicks; i++) {
            const ratio = i / (totalTicks - 1);
            const angle = Math.PI + ratio * Math.PI;
            const x1 = cx + Math.cos(angle) * rInner;
            const y1 = cy + Math.sin(angle) * rInner;
            const x2 = cx + Math.cos(angle) * rOuter;
            const y2 = cy + Math.sin(angle) * rOuter;

            const isActive = i < activeTicks;
            let stroke = "var(--bg-pill)";
            if (isActive) {
                stroke = ratio < 0.65 ? "var(--brand-primary)" : "#9eb85d";
            }
            lines += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${stroke}" stroke-width="3.2" stroke-linecap="round" />`;
        }

        svg.innerHTML = lines;
    }

    updateSummaryData() {
        const products = window.inventoryManager ? window.inventoryManager.getAll() : [];
        const alerts = window.alertManager ? window.alertManager.getActiveAlerts() : [];
        const kardexMovs = window.kardexManager ? window.kardexManager.getAllMovements() : [];

        let totalUnits = 0;
        let totalValue = 0;
        let totalKg = 0;
        let lowItems = [];
        let outCount = 0;

        products.forEach(p => {
            totalUnits += p.stockCurrent || 0;
            totalValue += (p.stockCurrent || 0) * (p.unitPrice || 0);
            totalKg += (p.stockCurrent || 0) * (p.unitWeightKg || 0);
            if (p.status === "OUT_OF_STOCK") {
                outCount++;
                lowItems.push(p);
            } else if (p.status === "LOW_STOCK") {
                lowItems.push(p);
            }
        });

        const healthyCount = Math.max(0, products.length - lowItems.length);
        const healthPct = products.length > 0 ? ((healthyCount / products.length) * 100) : 100;

        this.updateGlobalBadges(products, alerts.length);

        const setText = (id, txt) => {
            const el = document.getElementById(id);
            if (el) el.textContent = txt;
        };

        setText("dash-kpi-units", totalUnits.toLocaleString("es-PE"));
        setText("dash-kpi-skus-sub", `${products.length} SKUs • 5 secciones`);
        setText("dash-kpi-value", `S/. ${Math.round(totalValue).toLocaleString("es-PE")}`);
        setText("dash-kpi-low", String(lowItems.length));
        setText("dash-kpi-low-sub", `${lowItems.length} críticos • ${alerts.length} alertas`);
        setText("dash-kpi-health", `${healthPct.toFixed(1)}%`);
        setText("dash-kpi-moves", String(kardexMovs.length));
        setText("dash-kpi-tons", `${(totalKg / 1000).toFixed(2)} Ton`);
        setText("summary-alert-count-badge", `${alerts.length} Activas`);

        const outEl = document.getElementById("dash-kpi-out");
        if (outEl) {
            const warnSvg = window.CrollIcons ? window.CrollIcons.alertTriangle("", 12) : "";
            outEl.innerHTML = `${warnSvg} <span>${outCount} agotado${outCount === 1 ? "" : "s"}</span>`;
        }

        const welcomeSub = document.getElementById("welcome-stock-summary");
        if (welcomeSub) {
            welcomeSub.innerHTML = `Esto es lo que ocurre hoy en almacén: <strong>${lowItems.length} equipos por reponer</strong> y <strong>${kardexMovs.length} movimientos</strong> en Kardex.`;
        }

        const thumbsEl = document.getElementById("dash-low-thumbs");
        if (thumbsEl) {
            thumbsEl.innerHTML = lowItems.slice(0, 3).map(p =>
                `<img src="${window.sanitizeImageUrl(p.imageUrl)}" alt="${window.escapeHtml(p.sku)}" title="${window.escapeHtml(p.name)}" onerror="this.src='https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=100&auto=format&fit=crop&q=80'">`
            ).join("");
        }

        this.renderStockHealthGauge(healthPct);

        const alertListEl = document.getElementById("summary-mini-alerts");
        if (alertListEl) {
            if (alerts.length === 0) {
                alertListEl.innerHTML = `<div style="font-size: 0.78rem; color: var(--brand-primary); font-weight: 700;">Sin alertas activas en almacén.</div>`;
            } else {
                alertListEl.innerHTML = alerts.slice(0, 2).map(a => `
                    <div class="mini-alert-row ${a.severity === 'CRITICAL' ? 'is-critical' : ''}">
                        <div style="min-width: 0;">
                            <div style="font-size: 0.78rem; font-weight: 800; color: var(--text-main); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${window.escapeHtml(a.title)}</div>
                            <div style="font-size: 0.7rem; color: var(--text-muted);">${window.escapeHtml(a.sku)} &bull; ${window.escapeHtml(a.timestamp)}</div>
                        </div>
                        <button type="button" class="btn-soft-pill" onclick="window.app.navigate('alerts')">Ver</button>
                    </div>
                `).join("");
            }
        }
    }

    renderProductsTable() {
        const allProducts = window.inventoryManager ? window.inventoryManager.getAll() : [];
        const tbody = document.getElementById("products-table-body");
        const gridBody = document.getElementById("products-grid-body");
        const countLabel = document.getElementById("table-count-label");
        const I = window.CrollIcons || {};

        // Actualizar KPIs del Catálogo
        let totalUnits = 0;
        let totalValue = 0;
        let lowCount = 0;
        let outCount = 0;
        const catCounts = { ALL: allProducts.length, "CAT-SERV": 0, "CAT-ELEC": 0, "CAT-COMP": 0, "CAT-SENS": 0, "CAT-ACC": 0 };

        allProducts.forEach(p => {
            totalUnits += p.stockCurrent || 0;
            totalValue += (p.stockCurrent || 0) * (p.unitPrice || 0);
            if (p.status === "OUT_OF_STOCK") { outCount++; lowCount++; }
            else if (p.status === "LOW_STOCK") { lowCount++; }
            if (catCounts[p.categoryCode] !== undefined) catCounts[p.categoryCode]++;
        });

        const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
        setText("cat-kpi-skus", String(allProducts.length));
        setText("cat-kpi-units", totalUnits.toLocaleString("es-PE"));
        setText("cat-kpi-value", `S/. ${Math.round(totalValue).toLocaleString("es-PE")}`);
        setText("cat-kpi-low", String(lowCount));
        setText("cat-kpi-out-pill", `${outCount} agotado${outCount === 1 ? "" : "s"}`);
        setText("low-only-count", String(lowCount));

        setText("count-cat-ALL", String(catCounts.ALL));
        setText("count-cat-SERV", String(catCounts["CAT-SERV"]));
        setText("count-cat-ELEC", String(catCounts["CAT-ELEC"]));
        setText("count-cat-COMP", String(catCounts["CAT-COMP"]));
        setText("count-cat-SENS", String(catCounts["CAT-SENS"]));
        setText("count-cat-ACC", String(catCounts["CAT-ACC"]));

        document.querySelectorAll("#catalog-category-pills .cat-pill-btn").forEach(btn => {
            btn.classList.toggle("active", btn.getAttribute("data-cat") === this.activeCategory);
        });

        const lowBtn = document.getElementById("btn-filter-low-only");
        if (lowBtn) lowBtn.classList.toggle("active-filter", this.lowStockOnly);

        let filtered = window.inventoryManager.filterProducts({
            search: this.activeSearch,
            category: this.activeCategory,
            weightRange: this.activeWeight
        });

        if (this.lowStockOnly) {
            filtered = filtered.filter(p => p.status === "LOW_STOCK" || p.status === "OUT_OF_STOCK");
        }

        if (countLabel) {
            countLabel.textContent = `Mostrando ${filtered.length} de ${allProducts.length} artículos`;
        }

        this.setCatalogViewMode(this.catalogViewMode);

        // Render Grid View (estilo video)
        if (gridBody) {
            if (filtered.length === 0) {
                gridBody.innerHTML = `
                    <div class="vessa-card" style="grid-column: 1 / -1; text-align: center; padding: 2.5rem; color: var(--text-muted);">
                        No se encontraron productos para el filtro seleccionado.
                    </div>
                `;
            } else {
                gridBody.innerHTML = filtered.map(p => {
                    let pillClass = "media-status-ok";
                    let pillIcon = I.checkCircle ? I.checkCircle("", 12) : "";
                    let pillText = "En stock";
                    let meterClass = "";

                    if (p.status === "OUT_OF_STOCK") {
                        pillClass = "media-status-out";
                        pillIcon = I.alertTriangle ? I.alertTriangle("", 12) : "";
                        pillText = "Agotado";
                        meterClass = "is-out";
                    } else if (p.status === "LOW_STOCK") {
                        pillClass = "media-status-low";
                        pillIcon = I.alertTriangle ? I.alertTriangle("", 12) : "";
                        pillText = "Stock bajo";
                        meterClass = "is-low";
                    }

                    const maxRef = Math.max(p.stockMax || 20, p.stockCurrent || 1);
                    const pct = Math.min(100, Math.round(((p.stockCurrent || 0) / maxRef) * 100));
                    const shortCat = (p.category || "").split("&")[0].trim();

                    return `
                        <article class="catalog-product-card">
                            <div class="product-card-media">
                                <img src="${window.sanitizeImageUrl(p.imageUrl)}" alt="${window.escapeHtml(p.name)}" onerror="this.src='https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=500&auto=format&fit=crop&q=80'">
                                <span class="media-status-pill ${pillClass}">${pillIcon} <span>${pillText}</span></span>
                            </div>
                            <div class="product-card-body">
                                <div class="product-card-title-row">
                                    <h3 class="product-card-name" title="${window.escapeHtml(p.name)}">${window.escapeHtml(p.name)}</h3>
                                    <span class="product-cat-tag">${window.escapeHtml(shortCat)}</span>
                                </div>
                                <div class="product-card-sku">${window.escapeHtml(p.sku)} &bull; ${window.escapeHtml(p.brand || "Croll Tech")}</div>
                                <div class="product-card-price-row">
                                    <span class="product-card-price">S/. ${p.unitPrice.toLocaleString("es-PE", { minimumFractionDigits: 2 })}</span>
                                    <span class="product-card-weight">${p.unitWeightKg} kg</span>
                                </div>
                                <div class="product-stock-meter">
                                    <div class="stock-meter-row">
                                        <span>${window.escapeHtml(p.section || "SEC-A")}</span>
                                        <div class="stock-meter-track">
                                            <div class="stock-meter-fill ${meterClass}" style="width: ${pct}%;"></div>
                                        </div>
                                        <span class="stock-meter-qty">${p.stockCurrent}</span>
                                    </div>
                                    <div class="product-card-actions">
                                        <div class="product-card-actions-left">
                                            <button type="button" class="btn-icon-sq" onclick="window.labelsManager.openPrintModal('${window.escapeHtml(p.id)}')" title="Imprimir etiqueta">
                                                ${I.tag ? I.tag("", 14) : ""}
                                            </button>
                                            ${this.canManageCatalog() ? `
                                            <button type="button" class="btn-icon-sq" onclick="window.app.openEditProductModal('${window.escapeHtml(p.id)}')" title="Editar producto">
                                                ${I.edit ? I.edit("", 14) : ""}
                                            </button>
                                            <button type="button" class="btn-icon-sq btn-icon-danger" onclick="window.app.deleteProduct('${window.escapeHtml(p.id)}')" title="Eliminar producto">
                                                ${I.trash ? I.trash("", 14) : ""}
                                            </button>` : ""}
                                        </div>
                                        ${this.canMoveStock() ? `
                                        <button type="button" class="btn-soft-pill" onclick="window.scanner.openScanResultModal(window.inventoryManager.getById('${window.escapeHtml(p.id)}'))">
                                            ${I.arrowsSwitch ? I.arrowsSwitch("", 13) : ""}
                                            <span>Operar</span>
                                        </button>` : ""}
                                    </div>
                                </div>
                            </div>
                        </article>
                    `;
                }).join("");
            }
        }

        // Render List Table View
        if (!tbody) return;
        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
                        No se encontraron productos registrados en esta categoría o filtro.
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtered.map(p => {
            let statusBadge = `<span class="badge-status badge-in-stock">${I.checkCircle ? I.checkCircle("", 12) : ""} En Stock (${p.stockCurrent})</span>`;
            if (p.status === "OUT_OF_STOCK") {
                statusBadge = `<span class="badge-status badge-out-of-stock">${I.alertTriangle ? I.alertTriangle("", 12) : ""} Agotado (0 uds)</span>`;
            } else if (p.status === "LOW_STOCK") {
                statusBadge = `<span class="badge-status badge-low-stock">${I.alertTriangle ? I.alertTriangle("", 12) : ""} Crítico (${p.stockCurrent})</span>`;
            }

            const totalVal = (p.unitPrice * p.stockCurrent).toLocaleString("es-PE", { minimumFractionDigits: 2 });
            const totalKg = (p.unitWeightKg * p.stockCurrent).toFixed(1);
            const locationCode = p.locationCode || `${p.section || "SEC-A"} • ${p.rack || "EST-01"} • ${p.shelfLevel || "NIV-1"}`;

            return `
                <tr>
                    <td>
                        <div class="product-row-info">
                            <img src="${window.sanitizeImageUrl(p.imageUrl)}" alt="${window.escapeHtml(p.name)}" class="product-thumb" onerror="this.src='https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=100&auto=format&fit=crop&q=80'">
                            <div>
                                <div style="font-weight: 800; color: var(--text-main); font-size: 0.88rem;">${window.escapeHtml(p.name)}</div>
                                <div class="sku-code-pill">${window.escapeHtml(p.sku)} &bull; Barra: ${window.escapeHtml(p.barcode)}</div>
                            </div>
                        </div>
                    </td>
                    <td><strong style="font-size: 0.8rem; color: var(--text-muted);">${window.escapeHtml(p.category)}</strong></td>
                    <td>
                        <span class="location-tag-pill">${I.mapPin ? I.mapPin("", 12) : ""} ${window.escapeHtml(locationCode)}</span>
                    </td>
                    <td>
                        <div style="font-weight: 700; color: var(--text-main);">${p.unitWeightKg} kg</div>
                        <div style="font-size: 0.72rem; color: var(--text-muted);">Total: ${totalKg} kg</div>
                    </td>
                    <td style="font-weight: 600; font-family: var(--font-mono);">S/. ${p.unitPrice.toLocaleString("es-PE", { minimumFractionDigits: 2 })}</td>
                    <td style="font-weight: 800; color: var(--brand-primary); font-family: var(--font-mono);">S/. ${totalVal}</td>
                    <td>${statusBadge}</td>
                    <td style="text-align: right;">
                        <div style="display: flex; gap: 0.35rem; justify-content: flex-end; align-items: center;">
                            <button type="button" class="btn-icon-sq" onclick="window.labelsManager.openPrintModal('${p.id}')" title="Imprimir Etiqueta">
                                ${I.tag ? I.tag("", 14) : ""}
                            </button>
                            <button type="button" class="btn-icon-sq" onclick="window.app.openEditProductModal('${p.id}')" title="Editar Producto">
                                ${I.edit ? I.edit("", 14) : ""}
                            </button>
                            <button type="button" class="btn-soft-pill" onclick="window.scanner.openScanResultModal(window.inventoryManager.getById('${p.id}'))" title="Entrada / Salida">
                                ${I.arrowsSwitch ? I.arrowsSwitch("", 13) : ""} <span>Operar</span>
                            </button>
                            <button type="button" class="btn-icon-sq btn-icon-danger" onclick="window.app.deleteProduct('${p.id}')" title="Eliminar Producto">
                                ${I.trash ? I.trash("", 14) : ""}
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

        let html = '<option value="ALL">Kardex Consolidado (Todos los Productos)</option>';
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

        const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

        if (summary) {
            setText("kardex-kpi-in-val", `S/. ${summary.totalInVal.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`);
            setText("kardex-kpi-in-qty", `${summary.totalInQty} unidades ingresadas`);
            setText("kardex-kpi-out-val", `S/. ${summary.totalOutVal.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`);
            setText("kardex-kpi-out-qty", `${summary.totalOutQty} unidades despachadas`);
            setText("kardex-kpi-stock-qty", `${summary.currentStock} uds`);
            setText("kardex-kpi-stock-weight", `${summary.currentWeightKg.toFixed(1)} kg en existencias`);
            setText("kardex-kpi-total-val", `S/. ${summary.currentVal.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`);
            setText("kardex-kpi-avg-cost", `Costo Unitario: S/. ${summary.avgUnitCost.toLocaleString("es-PE", { minimumFractionDigits: 2 })}`);
        }

        setText("kardex-records-count", `${filtered.length} Movimientos`);
        const subtitleEl = document.getElementById("kardex-card-subtitle");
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
            let opBadgeClass = "kardex-badge-in";
            let opIcon = "+";
            if (m.type === "OUTBOUND") {
                opBadgeClass = "kardex-badge-out";
                opIcon = "-";
            } else if (m.type === "ADJUSTMENT") {
                opBadgeClass = "kardex-badge-adj";
                opIcon = "~";
            }

            const fmt = (n) => n > 0 ? `S/. ${n.toLocaleString("es-PE", { minimumFractionDigits: 2 })}` : "-";

            return `
                <tr>
                    <td>
                        <div style="font-family: var(--font-mono); font-size: 0.76rem; font-weight: 700;">${m.date.slice(0, 10)}</div>
                        <div style="color: var(--text-muted); font-size: 0.7rem;">${m.date.slice(11, 19)}</div>
                    </td>
                    <td><span class="kardex-badge-op ${opBadgeClass}">${opIcon} ${window.escapeHtml(m.operationLabel)}</span></td>
                    <td>
                        <div style="font-family: var(--font-mono); font-weight: 700; font-size: 0.78rem; color: var(--text-main);">${window.escapeHtml(m.documentNumber)}</div>
                        <div style="font-size: 0.7rem; color: var(--text-muted);">${window.escapeHtml(m.documentType)}</div>
                    </td>
                    <td>
                        <div style="font-weight: 800; font-size: 0.82rem; color: var(--text-main); max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${window.escapeHtml(m.productName)}">
                            ${window.escapeHtml(m.productName)}
                        </div>
                        <div class="sku-code-pill" style="font-size: 0.68rem;">${window.escapeHtml(m.sku)}</div>
                    </td>
                    <td class="td-in-highlight" style="text-align: center;">${m.inQty > 0 ? m.inQty : "-"}</td>
                    <td style="font-size: 0.77rem;">${fmt(m.inCostUnit)}</td>
                    <td class="td-in-highlight">${fmt(m.inTotalCost)}</td>
                    <td class="td-out-highlight" style="text-align: center;">${m.outQty > 0 ? m.outQty : "-"}</td>
                    <td style="font-size: 0.77rem;">${fmt(m.outCostUnit)}</td>
                    <td class="td-out-highlight">${fmt(m.outTotalCost)}</td>
                    <td class="td-bal-highlight" style="text-align: center;">${m.balanceQty} uds</td>
                    <td style="font-size: 0.77rem; font-weight: 600;">S/. ${(m.balanceCostAvg || 0).toLocaleString("es-PE", { minimumFractionDigits: 2 })}</td>
                    <td class="td-bal-highlight">S/. ${(m.balanceTotalValue || 0).toLocaleString("es-PE", { minimumFractionDigits: 2 })}</td>
                    <td>
                        <div style="font-weight: 600; font-size: 0.78rem;">${window.escapeHtml(m.operator)}</div>
                        <div style="font-size: 0.7rem; color: var(--text-muted);">${window.escapeHtml(m.originDestination || "Almacén")}</div>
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

        if (window.kardexManager && window.kardexManager.selectedProductId !== "ALL") {
            prodSelect.value = window.kardexManager.selectedProductId;
        }

        const typeEl = document.getElementById("kardex-modal-type");
        if (typeEl) typeEl.value = "INBOUND";
        const docNumEl = document.getElementById("kardex-modal-doc-num");
        if (docNumEl) docNumEl.value = "";
        const qtyEl = document.getElementById("kardex-modal-qty");
        if (qtyEl) qtyEl.value = "1";
        const destEl = document.getElementById("kardex-modal-dest");
        if (destEl) destEl.value = "";
        const notesEl = document.getElementById("kardex-modal-notes");
        if (notesEl) notesEl.value = "";
        const opEl = document.getElementById("kardex-modal-operator");
        if (opEl) opEl.value = this.currentUser?.name || "Administrador Croll";

        this.handleKardexModalTypeChange("INBOUND");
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
        const opSelect = document.getElementById("kardex-modal-op-type");
        const docSelect = document.getElementById("kardex-modal-doc-type");

        if (submitBtn) {
            if (type === "OUTBOUND") {
                submitBtn.style.background = "var(--brand-rose)";
                submitBtn.textContent = "Registrar Salida / Despacho";
            } else if (type === "INBOUND") {
                submitBtn.style.background = "";
                submitBtn.textContent = "Registrar Entrada / Compra";
            } else {
                submitBtn.style.background = "var(--brand-amber)";
                submitBtn.textContent = "Registrar Ajuste";
            }
        }
        if (opSelect) {
            if (type === "OUTBOUND") opSelect.value = "DESPACHO_OPERACION";
            else if (type === "ADJUSTMENT") opSelect.value = "AJUSTE_INVENTARIO";
            else opSelect.value = "COMPRA_RECEPCION";
        }
        if (docSelect) {
            if (type === "OUTBOUND") docSelect.value = "VALE_SALIDA";
            else if (type === "ADJUSTMENT") docSelect.value = "ACTA_AUDITORIA";
            else docSelect.value = "GUIA_REMISIÓN";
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

        let resulting = prod.stockCurrent;
        if (type === "INBOUND") resulting = prod.stockCurrent + qty;
        else if (type === "OUTBOUND") resulting = Math.max(0, prod.stockCurrent - qty);
        else resulting = qty;

        const curStockEl = document.getElementById("kardex-modal-preview-current-stock");
        const resStockEl = document.getElementById("kardex-modal-preview-result-stock");
        const totalValEl = document.getElementById("kardex-modal-preview-total-val");
        const totalKgEl = document.getElementById("kardex-modal-preview-total-kg");

        if (curStockEl) curStockEl.textContent = `${prod.stockCurrent} unidades`;
        if (resStockEl) {
            resStockEl.textContent = `${resulting} unidades`;
            resStockEl.style.color = resulting <= prod.stockMin ? "var(--brand-rose)" : "var(--brand-primary)";
        }
        if (totalValEl) totalValEl.textContent = `S/. ${(qty * cost).toLocaleString("es-PE", { minimumFractionDigits: 2 })}`;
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
                this.showToast("Ingrese el número de Guía o Comprobante.", "error");
                return;
            }
            if (Number.isNaN(quantity) || quantity < 1) {
                this.showToast("La cantidad debe ser mayor o igual a 1.", "error");
                return;
            }
            if (Number.isNaN(unitCost) || unitCost < 0) {
                this.showToast("El costo unitario no es válido.", "error");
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
            if (window.warehouseMap) window.warehouseMap.render();
            this.showToast(`Movimiento Kardex registrado: ${mov.documentNumber}`, "success");
        } catch (err) {
            this.showToast(err.message || "Error al registrar en Kardex", "error");
        }
    }

    renderAlertsView() {
        const container = document.getElementById("alerts-view-list");
        if (!container) return;
        const I = window.CrollIcons || {};

        const alerts = window.alertManager.getActiveAlerts();
        if (alerts.length === 0) {
            container.innerHTML = `
                <div class="vessa-card" style="text-align: center; padding: 3rem;">
                    <div style="color: var(--brand-primary); margin-bottom: 0.75rem;">${I.checkCircle ? I.checkCircle("", 36) : ""}</div>
                    <h3 style="font-size: 1.15rem; font-weight: 800;">Todo en orden</h3>
                    <p style="color: var(--text-muted); font-size: 0.88rem; margin-top: 0.35rem;">No hay alertas pendientes de stock ni excesos de peso.</p>
                </div>
            `;
            return;
        }

        container.innerHTML = alerts.map(a => `
            <div class="vessa-card" style="margin-bottom: 0.9rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; border-left: 5px solid ${a.severity === 'CRITICAL' ? 'var(--brand-rose)' : 'var(--brand-amber)'};">
                <div>
                    <h4 style="font-size: 1rem; font-weight: 800; color: var(--text-main); margin-bottom: 0.25rem; display: flex; align-items: center; gap: 0.45rem;">
                        <span style="color: ${a.severity === 'CRITICAL' ? 'var(--brand-rose)' : 'var(--brand-amber)'}; display: inline-flex;">${I.alertTriangle ? I.alertTriangle("", 17) : ""}</span>
                        <span>${window.escapeHtml(a.title)}</span>
                    </h4>
                    <p style="font-size: 0.84rem; color: var(--text-muted); margin-bottom: 0.4rem;">${window.escapeHtml(a.message)}</p>
                    <div style="font-size: 0.75rem; color: var(--text-muted);">SKU: <span class="sku-code-pill">${window.escapeHtml(a.sku)}</span> &bull; ${window.escapeHtml(a.timestamp)}</div>
                </div>
                <button type="button" class="btn-emerald-pill btn-animated" onclick="window.app.resolveAlert('${a.id}')">
                    ${I.check ? I.check("", 15) : ""}
                    <span>Marcar Atendida</span>
                </button>
            </div>
        `).join("");
    }

    resolveAlert(id) {
        window.alertManager.resolveAlert(id);
        this.renderAlertsView();
        this.updateSummaryData();
        this.showToast("Alerta marcada como atendida.", "success");
    }

    setReportPeriod(period, btnEl) {
        if (btnEl) {
            btnEl.parentElement.querySelectorAll(".period-pill-btn").forEach(b => b.classList.remove("active"));
            btnEl.classList.add("active");
        }
        if (window.statsManager) {
            window.statsManager.renderReportsChart(period);
        }
    }

    renderReportsView() {
        const products = window.inventoryManager ? window.inventoryManager.getAll() : [];
        const kardexSummary = window.kardexManager ? window.kardexManager.getProductKardexSummary("ALL") : null;
        const reportTable = document.getElementById("reports-summary-table");
        const rankingEl = document.getElementById("reports-category-ranking");

        let totalVal = 0;
        let totalKg = 0;
        let totalUnits = 0;
        const byCat = {};

        products.forEach(p => {
            const sub = (p.stockCurrent || 0) * (p.unitPrice || 0);
            totalVal += sub;
            totalKg += (p.stockCurrent || 0) * (p.unitWeightKg || 0);
            totalUnits += p.stockCurrent || 0;

            if (!byCat[p.category]) byCat[p.category] = { name: p.category, value: 0, skus: 0 };
            byCat[p.category].value += sub;
            byCat[p.category].skus += 1;
        });

        const setText = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
        setText("report-total-val", `S/. ${Math.round(totalVal).toLocaleString("es-PE")}`);
        setText("report-total-kg", `${(totalKg / 1000).toFixed(2)} Ton`);
        setText("report-total-units", `${totalUnits.toLocaleString("es-PE")} uds`);
        if (kardexSummary) {
            setText("report-in-val", `S/. ${Math.round(kardexSummary.totalInVal).toLocaleString("es-PE")}`);
            setText("report-out-val", `S/. ${Math.round(kardexSummary.totalOutVal).toLocaleString("es-PE")}`);
        }

        if (rankingEl) {
            const sortedCats = Object.values(byCat).sort((a, b) => b.value - a.value);
            const maxVal = sortedCats.length > 0 ? Math.max(1, sortedCats[0].value) : 1;

            rankingEl.innerHTML = sortedCats.map((cat, idx) => {
                const pct = Math.round((cat.value / maxVal) * 100);
                const share = totalVal > 0 ? ((cat.value / totalVal) * 100).toFixed(1) : "0.0";
                return `
                    <div class="ranking-item">
                        <span class="ranking-num">${idx + 1}</span>
                        <div class="ranking-body">
                            <div class="ranking-top">
                                <span class="ranking-name">${cat.name}</span>
                                <span class="ranking-val">S/. ${Math.round(cat.value).toLocaleString("es-PE")}</span>
                            </div>
                            <div class="ranking-meta">${cat.skus} SKUs &bull; ${share}% del total</div>
                            <div class="ranking-bar-track">
                                <div class="ranking-bar-fill" style="width: ${pct}%;"></div>
                            </div>
                        </div>
                    </div>
                `;
            }).join("");
        }

        if (reportTable) {
            reportTable.innerHTML = products.map(p => `
                <tr>
                    <td><strong class="sku-code-pill">${window.escapeHtml(p.sku)}</strong></td>
                    <td>${window.escapeHtml(p.name)}</td>
                    <td>${window.escapeHtml(p.category)}</td>
                    <td>${p.stockCurrent} uds</td>
                    <td>${p.unitWeightKg} kg</td>
                    <td style="font-family: var(--font-mono);">S/. ${p.unitPrice.toLocaleString("es-PE", { minimumFractionDigits: 2 })}</td>
                    <td style="font-weight: 800; color: var(--brand-primary); font-family: var(--font-mono);">S/. ${(p.stockCurrent * p.unitPrice).toLocaleString("es-PE", { minimumFractionDigits: 2 })}</td>
                </tr>
            `).join("");
        }

        if (window.statsManager) {
            window.statsManager.renderReportsChart();
        }
    }

    async renderUsersTable() {
        const tbody = document.getElementById("users-table-body");
        if (!tbody) return;
        if (!this.isAdmin()) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:2rem;color:var(--brand-rose);font-weight:700;">Acceso restringido únicamente a ADMIN TOTAL (RBAC).</td></tr>`;
            return;
        }
        const I = window.CrollIcons || {};
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:1.5rem;color:var(--text-muted);">Verificando directorio seguro desde el servidor...</td></tr>`;

        try {
            const resp = await window.crollFetch("/api/v1/users");
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok || !data.success) {
                tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:1.5rem;color:var(--brand-rose);">${window.escapeHtml(data.error || "No autorizado")}</td></tr>`;
                return;
            }
            this.usersList = data.users || [];
        } catch (err) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:1.5rem;color:var(--brand-rose);">Error de conexión con la API segura de usuarios.</td></tr>`;
            return;
        }

        tbody.innerHTML = this.usersList.map(u => `
            <tr>
                <td><strong>#${u.id}</strong></td>
                <td><span class="sku-code-pill">${window.escapeHtml(u.username)}</span></td>
                <td><strong>${window.escapeHtml(u.name)}</strong></td>
                <td><span class="badge-status badge-in-stock" style="font-weight: 800;">${window.escapeHtml(u.role)}</span></td>
                <td>
                    <span class="badge-status ${u.status === 'ACTIVO' ? 'badge-in-stock' : 'badge-out-of-stock'}">
                        ${u.status === "ACTIVO" ? (I.checkCircle ? I.checkCircle("", 12) : "") : (I.xCircle ? I.xCircle("", 12) : "")}
                        <span>${window.escapeHtml(u.status)}</span>
                    </span>
                </td>
                <td style="text-align: right;">
                    <div style="display: flex; gap: 0.35rem; justify-content: flex-end;">
                        <button type="button" class="btn-soft-pill" onclick="window.app.openEditUserModal(${Number(u.id)})" title="Editar Usuario">
                            ${I.edit ? I.edit("", 13) : ""} <span>Editar</span>
                        </button>
                        ${u.username !== "admin" ? `
                            <button type="button" class="btn-icon-sq btn-icon-danger" onclick="window.app.deleteUser(${Number(u.id)})" title="Eliminar Usuario">
                                ${I.trash ? I.trash("", 14) : ""}
                            </button>
                        ` : ""}
                    </div>
                </td>
            </tr>
        `).join("");
    }

    openAddUserModal() {
        if (!this.isAdmin()) {
            this.showToast("Solo ADMIN TOTAL puede registrar usuarios.", "error");
            return;
        }
        this.editingUserId = null;
        document.getElementById("user-modal-title").textContent = "Registrar Nuevo Usuario";
        document.getElementById("btn-save-user-submit").textContent = "Guardar Usuario";
        document.getElementById("user-crud-id").value = "";
        document.getElementById("user-crud-username").value = "";
        const pwdEl = document.getElementById("user-crud-password");
        pwdEl.value = "";
        pwdEl.required = true;
        pwdEl.placeholder = "Mínimo 8 caracteres";
        document.getElementById("user-crud-name").value = "";
        document.getElementById("user-crud-role").value = "OPERADOR";
        document.getElementById("user-crud-status").value = "ACTIVO";
        this.openModal("user-crud-modal");
    }

    openEditUserModal(userId) {
        if (!this.isAdmin()) {
            this.showToast("Solo ADMIN TOTAL puede editar usuarios.", "error");
            return;
        }
        const u = this.usersList.find(x => x.id === userId);
        if (!u) return;

        this.editingUserId = userId;
        document.getElementById("user-modal-title").textContent = `Editar Usuario: ${u.username}`;
        document.getElementById("btn-save-user-submit").textContent = "Actualizar Usuario";
        document.getElementById("user-crud-id").value = u.id;
        document.getElementById("user-crud-username").value = u.username;
        const pwdEl = document.getElementById("user-crud-password");
        pwdEl.value = "";
        pwdEl.required = false;
        pwdEl.placeholder = "Dejar vacío para mantener contraseña actual";
        document.getElementById("user-crud-name").value = u.name;
        document.getElementById("user-crud-role").value = u.role;
        document.getElementById("user-crud-status").value = u.status;
        this.openModal("user-crud-modal");
    }

    async saveUser() {
        if (!this.isAdmin()) {
            this.showToast("Acceso denegado (RBAC).", "error");
            return;
        }
        const username = document.getElementById("user-crud-username").value.trim();
        const name = document.getElementById("user-crud-name").value.trim();
        const role = document.getElementById("user-crud-role").value;
        const status = document.getElementById("user-crud-status").value;
        const password = document.getElementById("user-crud-password").value;

        if (!username || !name) {
            this.showToast("Complete todos los campos obligatorios.", "error");
            return;
        }
        if (!this.editingUserId && password.length < 8) {
            this.showToast("La contraseña debe tener al menos 8 caracteres.", "error");
            return;
        }

        const payload = { username, name, role, status };
        if (password) payload.password = password;

        try {
            const url = this.editingUserId ? `/api/v1/users/${this.editingUserId}` : "/api/v1/users";
            const method = this.editingUserId ? "PUT" : "POST";
            const resp = await window.crollFetch(url, { method, body: JSON.stringify(payload) });
            const data = await resp.json().catch(() => ({}));
            if (!resp.ok || !data.success) {
                this.showToast(data.error || "No se pudo guardar el usuario.", "error");
                return;
            }
            this.closeModal("user-crud-modal");
            await this.renderUsersTable();
            this.showToast(this.editingUserId ? `Usuario '${username}' actualizado.` : `Usuario '${username}' registrado con seguridad PBKDF2.`, "success");
        } catch (err) {
            this.showToast("Error de conexión al guardar usuario.", "error");
        }
    }

    async deleteUser(userId) {
        if (!this.isAdmin()) {
            this.showToast("Acceso denegado (RBAC).", "error");
            return;
        }
        const u = this.usersList.find(x => x.id === userId);
        if (!u) return;

        if (u.username === "admin") {
            this.showToast("No se puede eliminar el usuario administrador principal.", "error");
            return;
        }

        if (confirm(`¿Está seguro de eliminar al usuario '${u.name}' (${u.username})?`)) {
            try {
                const resp = await window.crollFetch(`/api/v1/users/${userId}`, { method: "DELETE" });
                const data = await resp.json().catch(() => ({}));
                if (!resp.ok || !data.success) {
                    this.showToast(data.error || "Error al eliminar usuario.", "error");
                    return;
                }
                await this.renderUsersTable();
                this.showToast(`Usuario '${u.username}' eliminado.`, "info");
            } catch (err) {
                this.showToast("Error de conexión al eliminar usuario.", "error");
            }
        }
    }

    executeStockOperation(type) {
        const barcode = document.getElementById("scan-target-barcode").value;
        const qty = parseInt(document.getElementById("scan-qty-input").value, 10) || 1;
        const guide = (document.getElementById("scan-guide-input").value || "").trim() || ("OP-" + Date.now().toString().slice(-4));
        const prod = window.inventoryManager.getByBarcodeOrSku(barcode);

        if (!prod) return;

        try {
            window.kardexManager.registerMovement({
                productId: prod.id,
                type,
                operationType: type === "INBOUND" ? "COMPRA_RECEPCION" : "DESPACHO_OPERACION",
                documentType: type === "INBOUND" ? "GUIA_REMISIÓN" : "VALE_SALIDA",
                documentNumber: guide,
                quantity: qty,
                unitCost: prod.unitPrice,
                operator: this.currentUser?.name || "Administrador Croll",
                originDestination: prod.locationCode || "Almacén Central",
                notes: "Operación rápida desde escáner / catálogo"
            });

            if (window.scanner) window.scanner.playBeep(true);

            this.closeModal("scan-action-modal");
            this.renderProductsTable();
            this.renderKardexTable();
            this.updateSummaryData();
            if (window.warehouseMap) window.warehouseMap.render();

            const opName = type === "INBOUND" ? "Entrada (Stock-In)" : "Salida (Despacho)";
            this.showToast(`${opName} de ${qty} uds registrada en Kardex.`, "success");
        } catch (err) {
            if (window.scanner) window.scanner.playBeep(false);
            this.showToast(err.message || "Error al ejecutar operación de stock.", "error");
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
        if (!this.canManageCatalog()) {
            this.showToast("Su rol no tiene permiso para crear productos (RBAC).", "error");
            return;
        }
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
        if (!this.canManageCatalog()) {
            this.showToast("Su rol no tiene permiso para editar productos (RBAC).", "error");
            return;
        }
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
            const pin = window.CrollIcons ? window.CrollIcons.mapPin("", 12) : "";
            previewEl.innerHTML = `${pin} <span>${section} &bull; ${rack} &bull; ${level}</span>`;
        }
    }

    saveProduct() {
        const form = document.getElementById("new-product-form");
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const sku = document.getElementById("new-prod-sku").value.trim().toUpperCase();
        const barcode = document.getElementById("new-prod-barcode").value.trim();
        const name = document.getElementById("new-prod-name").value.trim();
        const weight = parseFloat(document.getElementById("new-prod-weight").value);
        const price = parseFloat(document.getElementById("new-prod-price").value);

        if (!sku || !barcode || !name) {
            this.showToast("Complete SKU, código de barras y nombre del producto.", "error");
            return;
        }
        if (Number.isNaN(weight) || weight < 0 || Number.isNaN(price) || price < 0) {
            this.showToast("Peso y precio deben ser valores numéricos válidos.", "error");
            return;
        }

        const duplicate = window.inventoryManager.getAll().find(p =>
            p.id !== this.editingProductId &&
            (p.sku.toUpperCase() === sku || p.barcode === barcode)
        );
        if (duplicate) {
            this.showToast(`Ya existe un producto con ese SKU o código de barras (${duplicate.sku}).`, "error");
            return;
        }

        const section = document.getElementById("new-prod-section")?.value || "SEC-A";
        const rack = document.getElementById("new-prod-rack")?.value || "EST-01";
        const shelfLevel = document.getElementById("new-prod-level")?.value || "NIV-1";

        const prodData = {
            sku,
            barcode,
            name,
            category: document.getElementById("new-prod-category").value,
            section,
            rack,
            shelfLevel,
            unitWeightKg: weight,
            unitPrice: price,
            stockCurrent: document.getElementById("new-prod-stock").value,
            stockMin: document.getElementById("new-prod-min").value,
            imageUrl: document.getElementById("new-prod-image").value.trim()
        };

        if (this.editingProductId) {
            const updated = window.inventoryManager.updateProduct(this.editingProductId, prodData);
            this.showToast(`Producto '${updated.name}' actualizado.`, "success");
        } else {
            const newProd = window.inventoryManager.addProduct(prodData);
            this.showToast(`Producto agregado en ${newProd.locationCode}.`, "success");
        }

        this.closeModal("add-product-modal");
        form.reset();
        this.renderProductsTable();
        this.renderKardexTable();
        this.updateSummaryData();
        if (window.warehouseMap) window.warehouseMap.render();
    }

    deleteProduct(productId) {
        if (!this.canManageCatalog()) {
            this.showToast("Su rol no tiene permiso para eliminar productos (RBAC).", "error");
            return;
        }
        const prod = window.inventoryManager.getById(productId);
        if (!prod) return;

        if (confirm(`¿Está seguro de eliminar el producto '${prod.name}' (${prod.sku}) del catálogo?`)) {
            window.inventoryManager.deleteProduct(productId);
            this.renderProductsTable();
            this.renderKardexTable();
            this.updateSummaryData();
            if (window.warehouseMap) window.warehouseMap.render();
            this.showToast(`Producto '${prod.name}' eliminado.`, "info");
        }
    }

    showToast(message, type = "info") {
        const container = document.getElementById("toast-container");
        if (!container) return;

        const I = window.CrollIcons || {};
        let iconSvg = I.info ? I.info("", 16) : "";
        if (type === "error") iconSvg = I.xCircle ? I.xCircle("", 16) : "";
        else if (type === "success") iconSvg = I.checkCircle ? I.checkCircle("", 16) : "";

        const toast = document.createElement("div");
        toast.className = `toast-item toast-${type}`;
        toast.innerHTML = `<span style="display:inline-flex;flex-shrink:0;">${iconSvg}</span><span></span>`;
        toast.querySelector("span:last-child").textContent = message;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transition = "opacity 0.25s ease";
            setTimeout(() => toast.remove(), 250);
        }, 3200);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    window.app = new CrollApp();
    window.app.init();
});
