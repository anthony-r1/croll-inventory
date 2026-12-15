/**
 * INVENTARIOS CROLL - VISUALIZADOR 2D INTERACTIVO DE ALMACÉN
 * Gestión gráfica de Secciones (A-E), Racks/Estantes (EST-01 a EST-04) y Niveles (NIV-1 a NIV-4)
 */

class WarehouseMapManager {
    constructor() {
        this.selectedSection = "SEC-A";
        this.filterMode = "ALL"; // 'ALL' | 'CRITICAL' | 'HEAVY' | 'OCCUPIED'

        this.sectionsData = {
            "SEC-A": {
                name: "Sección A: Servidores & Redes",
                type: "Zona de Alto Tráfico & Datacenter",
                category: "Servidores & Redes",
                color: "#1d6f4a",
                maxLoadKg: 2000,
                description: "Racks reforzados para servidores blade, switches de 48 puertos y routers industriales."
            },
            "SEC-B": {
                name: "Sección B: Microelectrónica & IoT",
                type: "Zona Antiestática (ESD)",
                category: "Componentes & Electrónica",
                color: "#10b981",
                maxLoadKg: 800,
                description: "Gaveteros y estantes aislados para microcontroladores ESP32, chips Raspberry Pi y módulos IoT."
            },
            "SEC-C": {
                name: "Sección C: Hardware & Workstations",
                type: "Zona de Seguridad & Alto Valor",
                category: "Hardware & Computación",
                color: "#8b5cf6",
                maxLoadKg: 1500,
                description: "Estantería con cerradura para laptops MacBook Pro, GPUs RTX 4090 y procesadores Core i9."
            },
            "SEC-D": {
                name: "Sección D: Sensores & Robótica",
                type: "Zona de Precisión & Automatización",
                category: "Sensores & Automatización",
                color: "#f59e0b",
                maxLoadKg: 1000,
                description: "Estantes para sensores láser LiDAR, PLC Siemens y cámaras térmicas FLIR."
            },
            "SEC-E": {
                name: "Sección E: Infraestructura Eléctrica",
                type: "Zona de Carga Pesada & Alta Potencia",
                category: "Accesorios Eléctricos",
                color: "#ef4444",
                maxLoadKg: 3000,
                description: "Palets y base pesada para UPS trifásicos APC 10kVA, bobinas de cobre y multímetros Fluke."
            }
        };

        this.racks = ["EST-01", "EST-02", "EST-03", "EST-04"];
        this.levels = [
            { id: "NIV-4", label: "Nivel 4", sub: "Altillo / Reserva", maxKg: 150 },
            { id: "NIV-3", label: "Nivel 3", sub: "Gaveta Antiestática / Ligero", maxKg: 200 },
            { id: "NIV-2", label: "Nivel 2", sub: "Nivel Medio / Acceso Frecuente", maxKg: 300 },
            { id: "NIV-1", label: "Nivel 1", sub: "Piso / Base Carga Pesada", maxKg: 500 }
        ];
    }

    setSection(secCode) {
        this.selectedSection = secCode;
        document.querySelectorAll("[id^='tab-sec-']").forEach(btn => {
            const isTarget = btn.id === `tab-sec-${secCode.replace('SEC-', '')}`;
            btn.classList.toggle("active", isTarget);
        });
        this.render();
    }

    setFilter(mode, btnEl = null) {
        this.filterMode = mode;
        if (btnEl) {
            btnEl.parentElement.querySelectorAll(".bubble-chip-btn, .filter-btn").forEach(b => b.classList.remove("active"));
            btnEl.classList.add("active");
        }
        this.render();
    }

    render() {
        const secInfo = this.sectionsData[this.selectedSection];
        const allProducts = window.inventoryManager ? window.inventoryManager.getAll() : [];

        // Filtramos productos que pertenecen a la sección actual
        const secProducts = allProducts.filter(p => {
            const loc = p.locationCode || "";
            return loc.startsWith(this.selectedSection);
        });

        // Calcular KPIs de la sección
        const totalItemsCount = secProducts.reduce((sum, p) => sum + (p.stockCurrent || 0), 0);
        const totalWeightKg = secProducts.reduce((sum, p) => sum + ((p.unitWeightKg || 0) * (p.stockCurrent || 0)), 0);
        const totalSkus = secProducts.length;
        const totalSlots = 16; // 4 racks x 4 niveles

        // Contar slots ocupados
        const occupiedSlots = new Set();
        secProducts.forEach(p => {
            const loc = p.locationCode || "";
            const parts = loc.split(" • ");
            if (parts.length === 3) {
                occupiedSlots.add(`${parts[1]}_${parts[2]}`);
            }
        });
        const occupancyPct = Math.round((occupiedSlots.size / totalSlots) * 100);

        // Renderizar banner / header de sección
        const headerEl = document.getElementById("warehouse-sec-header");
        if (headerEl) {
            headerEl.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem;">
                    <div>
                        <div style="display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.25rem 0.75rem; border-radius: 999px; background: ${secInfo.color}18; color: ${secInfo.color}; font-size: 0.75rem; font-weight: 800; text-transform: uppercase; margin-bottom: 0.4rem;">
                            <span>${this.selectedSection}</span> • <span>${secInfo.type}</span>
                        </div>
                        <h2 style="font-size: 1.35rem; font-weight: 900; color: var(--text-main); margin: 0;">${secInfo.name}</h2>
                        <p style="font-size: 0.85rem; color: var(--text-muted); margin: 0.35rem 0 0 0;">${secInfo.description}</p>
                    </div>
                    <div style="display: flex; gap: 0.75rem;">
                        <button class="btn-primary-action btn-animated" onclick="window.app.openAddProductModal()" style="font-size: 0.8rem; padding: 0.5rem 1rem;">
                            + Asignar a Esta Sección
                        </button>
                    </div>
                </div>
            `;
        }

        // Renderizar mini KPIs
        const kpisEl = document.getElementById("warehouse-sec-kpis");
        if (kpisEl) {
            kpisEl.innerHTML = `
                <div class="kardex-kpi-card">
                    <div class="kardex-kpi-title">Ocupación de Espacio</div>
                    <div class="kardex-kpi-val" style="color: ${occupancyPct > 85 ? '#ef4444' : '#0077b6'};">${occupancyPct}%</div>
                    <div class="kardex-kpi-sub">${occupiedSlots.size} de ${totalSlots} ubicaciones en uso</div>
                </div>
                <div class="kardex-kpi-card">
                    <div class="kardex-kpi-title">Carga Física Actual</div>
                    <div class="kardex-kpi-val" style="color: #10b981;">${totalWeightKg.toFixed(1)} <span style="font-size: 0.85rem;">Kg</span></div>
                    <div class="kardex-kpi-sub">Capacidad máx: ${secInfo.maxLoadKg} Kg (${((totalWeightKg / secInfo.maxLoadKg) * 100).toFixed(1)}%)</div>
                </div>
                <div class="kardex-kpi-card">
                    <div class="kardex-kpi-title">SKUs Registrados</div>
                    <div class="kardex-kpi-val">${totalSkus} <span style="font-size: 0.85rem; color: var(--text-muted);">modelos</span></div>
                    <div class="kardex-kpi-sub">${totalItemsCount} unidades físicas totales</div>
                </div>
                <div class="kardex-kpi-card">
                    <div class="kardex-kpi-title">Estado de Seguridad</div>
                    <div class="kardex-kpi-val" style="color: var(--brand-primary); font-size: 1.15rem; display: flex; align-items: center; gap: 0.4rem;">
                        ${window.CrollIcons ? window.CrollIcons.shieldCheck("", 18) : ""} <span>AUDITADO</span>
                    </div>
                    <div class="kardex-kpi-sub">Temperatura y humedad nominales</div>
                </div>
            `;
        }

        // Renderizar Racks Grid
        const gridEl = document.getElementById("warehouse-racks-grid");
        if (!gridEl) return;

        gridEl.innerHTML = this.racks.map(rackCode => {
            // Productos en este rack
            const rackProducts = secProducts.filter(p => {
                const loc = p.locationCode || "";
                return loc.includes(rackCode);
            });

            const rackWeight = rackProducts.reduce((sum, p) => sum + ((p.unitWeightKg || 0) * (p.stockCurrent || 0)), 0);
            const rackMaxKg = 1000;
            const rackLoadPct = Math.min(100, Math.round((rackWeight / rackMaxKg) * 100));

            return `
                <div class="warehouse-rack-card">
                    <div class="warehouse-rack-header">
                        <div>
                            <div class="warehouse-rack-title">${rackCode}</div>
                            <div class="warehouse-rack-sub">${this.selectedSection} • Bahía de Almacenaje</div>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-size: 0.775rem; font-weight: 800; font-family: var(--font-mono); color: var(--text-main);">${rackWeight.toFixed(1)} / ${rackMaxKg} kg</div>
                            <div class="rack-load-bar-bg">
                                <div class="rack-load-bar-fill" style="width: ${rackLoadPct}%; background: ${rackLoadPct > 80 ? '#ef4444' : '#0077b6'};"></div>
                            </div>
                        </div>
                    </div>

                    <div class="warehouse-levels-stack">
                        ${this.levels.map(lvl => {
                            const locationStr = `${this.selectedSection} • ${rackCode} • ${lvl.id}`;
                            const productsInLevel = rackProducts.filter(p => (p.locationCode || "").includes(lvl.id));

                            const isOccupied = productsInLevel.length > 0;
                            const levelWeight = productsInLevel.reduce((sum, p) => sum + ((p.unitWeightKg || 0) * (p.stockCurrent || 0)), 0);
                            const hasCritical = productsInLevel.some(p => p.stockCurrent <= p.stockMin);

                            // Evaluar filtro
                            if (this.filterMode === "CRITICAL" && !hasCritical) return "";
                            if (this.filterMode === "OCCUPIED" && !isOccupied) return "";
                            if (this.filterMode === "HEAVY" && levelWeight < 10) return "";

                            return `
                                <div class="warehouse-level-slot ${isOccupied ? 'slot-occupied' : 'slot-empty'}" 
                                     onclick="window.warehouseMap.inspectSlot('${locationStr}')"
                                     title="Clic para inspeccionar ubicación ${locationStr}">
                                    <div class="slot-header-row">
                                        <div class="slot-badge-lvl">
                                            <span class="slot-lvl-code">${lvl.id}</span>
                                            <span class="slot-lvl-desc">${lvl.sub}</span>
                                        </div>
                                        <div class="slot-meta-tag">
                                            ${isOccupied 
                                                ? `<span style="color: ${hasCritical ? '#ef4444' : '#10b981'}; font-weight: 800;">${productsInLevel.length} Item(s) • ${levelWeight.toFixed(1)} kg</span>`
                                                : '<span style="color: var(--text-muted);">DISPONIBLE</span>'}
                                        </div>
                                    </div>

                                    ${productsInLevel.map(p => {
                                        const esc = window.escapeHtml || (s => String(s ?? ""));
                                        return `
                                        <div class="slot-product-pill ${p.stockCurrent <= p.stockMin ? 'slot-product-critical' : ''}">
                                            <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;">
                                                <span class="slot-prod-name" title="${esc(p.name)}">${esc(p.name)}</span>
                                                <span class="slot-prod-qty ${p.stockCurrent <= p.stockMin ? 'qty-low' : ''}">${p.stockCurrent} uds</span>
                                            </div>
                                            <div style="display: flex; align-items: center; justify-content: space-between; font-size: 0.7rem; color: var(--text-muted); margin-top: 0.15rem;">
                                                <span>${esc(p.sku)}</span>
                                                <span>S/. ${(p.unitPrice || 0).toFixed(2)}</span>
                                            </div>
                                        </div>
                                    `; }).join("")}
                                </div>
                            `;
                        }).join("")}
                    </div>
                </div>
            `;
        }).join("");
    }

    inspectSlot(locationStr) {
        const allProducts = window.inventoryManager ? window.inventoryManager.getAll() : [];
        const itemsInSlot = allProducts.filter(p => p.locationCode === locationStr);

        const modal = document.getElementById("slot-inspector-modal");
        if (!modal) return;

        const titleEl = document.getElementById("slot-inspect-title");
        if (titleEl) {
            const pinSvg = window.CrollIcons ? window.CrollIcons.mapPin("", 18) : "";
            titleEl.innerHTML = `${pinSvg} <span>Ubicación: ${locationStr}</span>`;
        }

        const listEl = document.getElementById("slot-inspect-items-list");
        if (listEl) {
            if (itemsInSlot.length === 0) {
                listEl.innerHTML = `
                    <div style="text-align: center; padding: 2rem; color: var(--text-muted);">
                        <p style="font-size: 0.95rem; font-weight: 600;">Esta ubicación física se encuentra 100% libre.</p>
                        <p style="font-size: 0.8rem; margin-top: 0.35rem;">Puedes asignar nuevos productos o transferir stock a este nivel.</p>
                    </div>
                `;
            } else {
                const esc = window.escapeHtml || (s => String(s ?? ""));
                const safeImg = window.sanitizeImageUrl || (u => u);
                listEl.innerHTML = itemsInSlot.map(p => `
                    <div style="display: flex; gap: 1rem; align-items: center; padding: 0.85rem; background: var(--bg-surface-hover); border: 1px solid var(--border-subtle); border-radius: 12px; margin-bottom: 0.75rem;">
                        <img src="${safeImg(p.imageUrl)}" alt="${esc(p.name)}" style="width: 52px; height: 52px; border-radius: 8px; object-fit: cover; border: 1px solid var(--border-subtle);">
                        <div style="flex: 1;">
                            <h4 style="font-size: 0.9rem; font-weight: 800; color: var(--text-main); margin: 0;">${esc(p.name)}</h4>
                            <div style="font-size: 0.775rem; color: var(--text-muted); margin-top: 0.2rem;">
                                SKU: <strong style="color: var(--text-main);">${esc(p.sku)}</strong> | Código: <strong>${esc(p.barcode)}</strong>
                            </div>
                            <div style="font-size: 0.775rem; color: var(--text-muted); margin-top: 0.15rem;">
                                Peso: <strong>${p.unitWeightKg} kg</strong> | Precio: <strong style="color: #0077b6;">S/. ${p.unitPrice.toFixed(2)}</strong>
                            </div>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-size: 1.15rem; font-weight: 900; font-family: var(--font-mono); color: ${p.stockCurrent <= p.stockMin ? '#ef4444' : '#10b981'};">
                                ${p.stockCurrent} uds
                            </div>
                            <button class="btn-soft-pill btn-animated" style="margin-top: 0.35rem;" onclick="window.labelsManager.openPrintModal('${esc(p.id)}')">
                                ${window.CrollIcons ? window.CrollIcons.tag("", 14) : ""} <span>Etiqueta</span>
                            </button>
                        </div>
                    </div>
                `).join("");
            }
        }

        window.app.openModal("slot-inspector-modal");
    }
}

window.warehouseMap = new WarehouseMapManager();
