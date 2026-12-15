/**
 * INVENTARIOS CROLL - TRAZABILIDAD POR NÚMEROS DE SERIE (SN / MAC ADDRESS)
 * Control unitario de hardware crítico (Servidores, Workstations, Switches, GPUs) con garantías.
 */

class SerialsManager {
    constructor() {
        this.statusFilter = "ALL";
        this.productFilter = "ALL";
        this.searchQuery = "";

        this.serialsList = [
            {
                id: "SN-001",
                serialNumber: "SN-DELL-PE-889021-US",
                macAddress: "00:14:22:01:23:45",
                productId: "d1",
                sku: "CROLL-SRV-101",
                productName: "Servidor Rack Dell PowerEdge R750 2U Dual Xeon",
                status: "EN_STOCK",
                locationCode: "SEC-A • EST-01 • NIV-1",
                warrantyExpires: "2028-10-15",
                warrantyYears: 3,
                inboundDate: "2026-09-10",
                dispatchedGuide: null,
                assignedClient: null
            },
            {
                id: "SN-002",
                serialNumber: "SN-DELL-PE-889022-US",
                macAddress: "00:14:22:01:23:46",
                productId: "d1",
                sku: "CROLL-SRV-101",
                productName: "Servidor Rack Dell PowerEdge R750 2U Dual Xeon",
                status: "EN_STOCK",
                locationCode: "SEC-A • EST-01 • NIV-1",
                warrantyExpires: "2028-10-15",
                warrantyYears: 3,
                inboundDate: "2026-09-10",
                dispatchedGuide: null,
                assignedClient: null
            },
            {
                id: "SN-003",
                serialNumber: "SN-CSCO-CAT-9300-01",
                macAddress: "F4:0F:1B:4A:88:99",
                productId: "d2",
                sku: "CROLL-SRV-102",
                productName: "Switch Administrable Cisco Catalyst 48P PoE+ 10G",
                status: "DESPACHADO",
                locationCode: "SEC-A • EST-02 • NIV-2",
                warrantyExpires: "2031-05-20",
                warrantyYears: 5,
                inboundDate: "2026-08-15",
                dispatchedGuide: "GR-2026-0941",
                assignedClient: "Datacenter Lima Sur"
            },
            {
                id: "SN-004",
                serialNumber: "SN-CSCO-CAT-9300-02",
                macAddress: "F4:0F:1B:4A:88:9A",
                productId: "d2",
                sku: "CROLL-SRV-102",
                productName: "Switch Administrable Cisco Catalyst 48P PoE+ 10G",
                status: "EN_STOCK",
                locationCode: "SEC-A • EST-02 • NIV-2",
                warrantyExpires: "2031-05-20",
                warrantyYears: 5,
                inboundDate: "2026-08-15",
                dispatchedGuide: null,
                assignedClient: null
            },
            {
                id: "SN-005",
                serialNumber: "SN-APPL-MBP-M3M-091",
                macAddress: "A4:83:E7:22:11:00",
                productId: "d10",
                sku: "CROLL-CMP-301",
                productName: "Laptop Workstation MacBook Pro 16\" M3 Max 64GB",
                status: "EN_STOCK",
                locationCode: "SEC-C • EST-01 • NIV-2",
                warrantyExpires: "2027-11-30",
                warrantyYears: 2,
                inboundDate: "2026-09-28",
                dispatchedGuide: null,
                assignedClient: null
            },
            {
                id: "SN-006",
                serialNumber: "SN-APPL-MBP-M3M-092",
                macAddress: "A4:83:E7:22:11:01",
                productId: "d10",
                sku: "CROLL-CMP-301",
                productName: "Laptop Workstation MacBook Pro 16\" M3 Max 64GB",
                status: "DESPACHADO",
                locationCode: "SEC-C • EST-01 • NIV-2",
                warrantyExpires: "2027-11-30",
                warrantyYears: 2,
                inboundDate: "2026-09-28",
                dispatchedGuide: "DESP-8841",
                assignedClient: "Área de Ingeniería & IA"
            },
            {
                id: "SN-007",
                serialNumber: "SN-NVDA-RTX4090-OC-55",
                macAddress: "N/A (PCIe HW-ID)",
                productId: "d11",
                sku: "CROLL-CMP-302",
                productName: "GPU NVIDIA GeForce RTX 4090 24GB GDDR6X",
                status: "EN_STOCK",
                locationCode: "SEC-C • EST-02 • NIV-2",
                warrantyExpires: "2029-03-12",
                warrantyYears: 3,
                inboundDate: "2026-09-01",
                dispatchedGuide: null,
                assignedClient: null
            },
            {
                id: "SN-008",
                serialNumber: "SN-APC-SRT10KXLI-01",
                macAddress: "00:C0:B7:44:99:11",
                productId: "d19",
                sku: "CROLL-ACC-501",
                productName: "UPS Online Trifásico APC Smart-UPS RT 10kVA",
                status: "EN_STOCK",
                locationCode: "SEC-E • EST-01 • NIV-1",
                warrantyExpires: "2028-06-01",
                warrantyYears: 2,
                inboundDate: "2026-08-20",
                dispatchedGuide: null,
                assignedClient: null
            },
            {
                id: "SN-009",
                serialNumber: "SN-FLUK-179-ESD-99",
                macAddress: "N/A (Instrumento)",
                productId: "d21",
                sku: "CROLL-ACC-503",
                productName: "Multímetro Digital Industrial Fluke 179 True-RMS",
                status: "EN_GARANTIA",
                locationCode: "SEC-E • EST-03 • NIV-3",
                warrantyExpires: "2027-02-18",
                warrantyYears: 1,
                inboundDate: "2026-07-10",
                dispatchedGuide: "GAR-2026-04",
                assignedClient: "Servicio Técnico Oficial Fluke"
            }
        ];
    }

    setFilter(status) {
        this.statusFilter = status;
        this.render();
    }

    setProductFilter(prodId) {
        this.productFilter = prodId;
        this.render();
    }

    setSearch(query) {
        this.searchQuery = (query || "").toLowerCase().trim();
        this.render();
    }

    getFilteredList() {
        return this.serialsList.filter(item => {
            const matchesStatus = this.statusFilter === "ALL" || item.status === this.statusFilter;
            const matchesProd = this.productFilter === "ALL" || item.productId === this.productFilter;
            const matchesSearch = !this.searchQuery || 
                item.serialNumber.toLowerCase().includes(this.searchQuery) ||
                item.macAddress.toLowerCase().includes(this.searchQuery) ||
                item.sku.toLowerCase().includes(this.searchQuery) ||
                item.productName.toLowerCase().includes(this.searchQuery) ||
                (item.dispatchedGuide && item.dispatchedGuide.toLowerCase().includes(this.searchQuery));

            return matchesStatus && matchesProd && matchesSearch;
        });
    }

    render() {
        const tableBody = document.getElementById("serials-table-body");
        if (!tableBody) return;

        const list = this.getFilteredList();

        // Renderizar KPIs
        const inStockCount = this.serialsList.filter(s => s.status === "EN_STOCK").length;
        const dispatchedCount = this.serialsList.filter(s => s.status === "DESPACHADO").length;
        const warrantyCount = this.serialsList.filter(s => s.status === "EN_GARANTIA").length;

        const kpisEl = document.getElementById("serials-kpis-summary");
        if (kpisEl) {
            kpisEl.innerHTML = `
                <div class="kardex-kpi-card">
                    <div class="kardex-kpi-title">Seriales en Almacén</div>
                    <div class="kardex-kpi-val" style="color: #10b981;">${inStockCount} <span style="font-size: 0.85rem;">unidades</span></div>
                    <div class="kardex-kpi-sub">Físicamente en racks verificados</div>
                </div>
                <div class="kardex-kpi-card">
                    <div class="kardex-kpi-title">Equipos Despachados</div>
                    <div class="kardex-kpi-val" style="color: #0077b6;">${dispatchedCount} <span style="font-size: 0.85rem;">unidades</span></div>
                    <div class="kardex-kpi-sub">Con guía y cliente asignado</div>
                </div>
                <div class="kardex-kpi-card">
                    <div class="kardex-kpi-title">En Garantía / RMA</div>
                    <div class="kardex-kpi-val" style="color: #f59e0b;">${warrantyCount} <span style="font-size: 0.85rem;">unidades</span></div>
                    <div class="kardex-kpi-sub">En soporte técnico del fabricante</div>
                </div>
                <div class="kardex-kpi-card">
                    <div class="kardex-kpi-title">Total Trazabilidad</div>
                    <div class="kardex-kpi-val">${this.serialsList.length} <span style="font-size: 0.85rem;">SNs</span></div>
                    <div class="kardex-kpi-sub">100% con MAC & Certificado</div>
                </div>
            `;
        }

        if (list.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="7" style="text-align: center; padding: 2.5rem; color: var(--text-muted);">
                        No se encontraron registros de seriales con los filtros aplicados.
                    </td>
                </tr>
            `;
            return;
        }

        const esc = window.escapeHtml || (s => String(s ?? ""));
        const I = window.CrollIcons || {};
        tableBody.innerHTML = list.map(item => {
            let statusBadge = "";
            if (item.status === "EN_STOCK") {
                statusBadge = `<span class="kardex-badge-op kardex-badge-in">${I.checkCircle ? I.checkCircle("", 13) : ""} <span>EN STOCK</span></span>`;
            } else if (item.status === "DESPACHADO") {
                statusBadge = `<span class="kardex-badge-op kardex-badge-info">${I.arrowUpRight ? I.arrowUpRight("", 13) : ""} <span>DESPACHADO</span></span>`;
            } else {
                statusBadge = `<span class="kardex-badge-op kardex-badge-adj">${I.wrench ? I.wrench("", 13) : ""} <span>EN GARANTÍA</span></span>`;
            }

            return `
                <tr>
                    <td>
                        <div style="font-family: var(--font-mono); font-weight: 800; color: var(--text-main); font-size: 0.85rem;">${esc(item.serialNumber)}</div>
                        <div style="font-size: 0.725rem; color: var(--text-muted); font-family: var(--font-mono);">MAC: ${esc(item.macAddress)}</div>
                    </td>
                    <td>
                        <div style="font-weight: 700; color: var(--text-main); font-size: 0.825rem;">${esc(item.productName)}</div>
                        <div style="font-size: 0.725rem; color: var(--text-muted);">${esc(item.sku)}</div>
                    </td>
                    <td>
                        <span class="location-tag-pill" style="font-size: 0.75rem;">${esc(item.locationCode)}</span>
                    </td>
                    <td>${statusBadge}</td>
                    <td>
                        <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-main);">${esc(item.warrantyExpires)}</div>
                        <div style="font-size: 0.7rem; color: var(--text-muted);">${item.warrantyYears} años de cobertura</div>
                    </td>
                    <td>
                        ${item.dispatchedGuide ? `
                            <div style="font-weight: 700; font-size: 0.8rem; color: var(--text-main);">${esc(item.dispatchedGuide)}</div>
                            <div style="font-size: 0.7rem; color: var(--text-muted);">${esc(item.assignedClient || 'Cliente General')}</div>
                        ` : `
                            <span style="font-size: 0.775rem; color: var(--text-muted);">- En inventario -</span>
                        `}
                    </td>
                    <td style="text-align: right;">
                        <button class="btn-soft-pill btn-animated" onclick="window.labelsManager.openPrintModal('${esc(item.productId)}')" title="Imprimir etiqueta con SN">
                            ${I.tag ? I.tag("", 14) : ""} <span>Imprimir</span>
                        </button>
                    </td>
                </tr>
            `;
        }).join("");
    }

    openRegisterModal() {
        const prodSelect = document.getElementById("new-serial-prod");
        if (prodSelect) {
            const products = window.inventoryManager ? window.inventoryManager.getAll() : [];
            prodSelect.innerHTML = products.map(p => 
                `<option value="${p.id}">${p.sku} - ${p.name}</option>`
            ).join("");
        }

        window.app.openModal("add-serial-modal");
    }

    saveNewSerial() {
        const prodId = document.getElementById("new-serial-prod").value;
        const sn = document.getElementById("new-serial-number").value.trim();
        const mac = document.getElementById("new-serial-mac").value.trim() || "N/A";
        const warrantyDate = document.getElementById("new-serial-warranty").value;

        if (!sn || !warrantyDate) {
            window.app.showToast("Complete los campos obligatorios.", "error");
            return;
        }

        const prod = window.inventoryManager ? window.inventoryManager.getById(prodId) : null;

        const newSerial = {
            id: `SN-${Date.now().toString().slice(-4)}`,
            serialNumber: sn,
            macAddress: mac,
            productId: prodId,
            sku: prod ? prod.sku : "CROLL-TECH",
            productName: prod ? prod.name : "Producto Tecnológico",
            status: "EN_STOCK",
            locationCode: prod ? prod.locationCode : "SEC-A • EST-01 • NIV-1",
            warrantyExpires: warrantyDate,
            warrantyYears: 3,
            inboundDate: new Date().toISOString().split("T")[0],
            dispatchedGuide: null,
            assignedClient: null
        };

        this.serialsList.unshift(newSerial);
        window.app.closeModal("add-serial-modal");
        this.render();
        window.app.showToast(`Serial ${sn} registrado con éxito.`, "success");
    }
}

window.serialsManager = new SerialsManager();
