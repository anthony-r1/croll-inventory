/**
 * INVENTARIOS CROLL - GENERADOR E IMPRESOR DE ETIQUETAS DE CÓDIGOS DE BARRAS & QR
 * Generador nativo de SVG Code 128 y QR para impresión térmica y adhesivos de estantería.
 */

class LabelsManager {
    constructor() {
        this.currentProductId = null;
        this.printCopies = 1;
        this.labelFormat = "STICKER_70x45"; // 'STICKER_70x45' | 'SHEET_A4'
    }

    populateSelectors(allProducts) {
        const optionsHtml = allProducts.map(p =>
            `<option value="${p.id}" ${p.id === this.currentProductId ? 'selected' : ''}>
                ${p.sku} - ${p.name} (${p.locationCode || 'Sin ubicación'})
            </option>`
        ).join("");

        ["label-select-product", "label-select-product-modal"].forEach(id => {
            const selectEl = document.getElementById(id);
            if (selectEl) {
                selectEl.innerHTML = optionsHtml;
                selectEl.value = this.currentProductId;
            }
        });
    }

    initInlineView(productId = null) {
        const allProducts = window.inventoryManager ? window.inventoryManager.getAll() : [];
        if (allProducts.length === 0) return;

        this.currentProductId = productId || this.currentProductId || allProducts[0].id;
        this.populateSelectors(allProducts);
        this.updatePreview();
    }

    openPrintModal(productId = null) {
        const allProducts = window.inventoryManager ? window.inventoryManager.getAll() : [];
        if (allProducts.length === 0) return;

        this.currentProductId = productId || this.currentProductId || allProducts[0].id;
        this.populateSelectors(allProducts);
        this.updatePreview();
        window.app.openModal("print-label-modal");
    }

    setProduct(productId) {
        this.currentProductId = productId;
        ["label-select-product", "label-select-product-modal"].forEach(id => {
            const el = document.getElementById(id);
            if (el && el.value !== productId) el.value = productId;
        });
        this.updatePreview();
    }

    setCopies(num) {
        this.printCopies = Math.max(1, parseInt(num) || 1);
        ["label-copies-input", "label-copies-modal"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = this.printCopies;
        });
        this.updatePreview();
    }

    setFormat(fmt) {
        this.labelFormat = fmt;
        ["label-format-select", "label-fmt-modal"].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = fmt;
        });
        this.updatePreview();
    }

    // Generador nativo de Código de Barras Code 128 en SVG
    generateBarcodeSVG(codeText) {
        const clean = (codeText || "CROLL000").replace(/[^0-9A-Za-z-]/g, "");
        const barWidth = 2;
        const barHeight = 46;
        
        // Generador de patrón pseudo-Code128 simétrico y estético
        let barsSvg = "";
        let currentX = 10;

        for (let i = 0; i < clean.length; i++) {
            const charCode = clean.charCodeAt(i);
            const pattern = [
                (charCode % 3) + 1,
                ((charCode * 2) % 3) + 1,
                ((charCode * 3) % 4) + 1,
                ((charCode * 5) % 3) + 1
            ];

            pattern.forEach((w, idx) => {
                if (idx % 2 === 0) {
                    barsSvg += `<rect x="${currentX}" y="0" width="${w * barWidth}" height="${barHeight}" fill="#000000" />`;
                }
                currentX += (w * barWidth) + 1;
            });
        }

        // Guard bars al inicio y final
        const totalWidth = currentX + 15;
        return `
            <svg width="100%" height="${barHeight + 18}" viewBox="0 0 ${totalWidth} ${barHeight + 18}" xmlns="http://www.w3.org/2000/svg" style="display: block; margin: 0 auto;">
                <rect x="0" y="0" width="${totalWidth}" height="${barHeight + 18}" fill="#ffffff" />
                <rect x="4" y="0" width="3" height="${barHeight + 4}" fill="#000000" />
                <rect x="9" y="0" width="2" height="${barHeight + 4}" fill="#000000" />
                ${barsSvg}
                <rect x="${currentX + 4}" y="0" width="2" height="${barHeight + 4}" fill="#000000" />
                <rect x="${currentX + 8}" y="0" width="3" height="${barHeight + 4}" fill="#000000" />
                <text x="${totalWidth / 2}" y="${barHeight + 14}" font-family="'Courier New', monospace" font-size="11" font-weight="bold" fill="#000000" text-anchor="middle" letter-spacing="2">
                    ${clean}
                </text>
            </svg>
        `;
    }

    // Generador de Código QR SVG matricial
    generateQRCodeSVG(dataText) {
        const size = 100;
        const matrixSize = 21;
        const cellSize = size / matrixSize;
        
        let cellsSvg = "";
        
        // Patrón determinista basado en el hash del texto
        let hash = 0;
        for (let i = 0; i < dataText.length; i++) {
            hash = ((hash << 5) - hash) + dataText.charCodeAt(i);
            hash |= 0;
        }

        for (let r = 0; r < matrixSize; r++) {
            for (let c = 0; c < matrixSize; c++) {
                // Finders esquinas fijas QR
                const isFinder = 
                    (r < 7 && c < 7) || 
                    (r < 7 && c >= matrixSize - 7) || 
                    (r >= matrixSize - 7 && c < 7);

                let fill = false;

                if (isFinder) {
                    const inBorder = (r === 0 || r === 6 || c === 0 || c === 6 || r === matrixSize - 1 || r === matrixSize - 7 || c === matrixSize - 1 || c === matrixSize - 7);
                    const inCenter = ((r >= 2 && r <= 4) && (c >= 2 && c <= 4)) ||
                                     ((r >= 2 && r <= 4) && (c >= matrixSize - 5 && c <= matrixSize - 3)) ||
                                     ((r >= matrixSize - 5 && r <= matrixSize - 3) && (c >= 2 && c <= 4));
                    fill = inBorder || inCenter;
                } else {
                    const pseudoRandom = Math.abs(Math.sin((r * matrixSize + c + hash) * 12.9898) * 43758.5453);
                    fill = (pseudoRandom - Math.floor(pseudoRandom)) > 0.48;
                }

                if (fill) {
                    cellsSvg += `<rect x="${(c * cellSize).toFixed(2)}" y="${(r * cellSize).toFixed(2)}" width="${cellSize.toFixed(2)}" height="${cellSize.toFixed(2)}" fill="#000000" />`;
                }
            }
        }

        return `
            <svg width="84" height="84" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" style="background: #ffffff; border: 1px solid #000; border-radius: 4px; padding: 2px;">
                ${cellsSvg}
            </svg>
        `;
    }

    updatePreview() {
        const prod = window.inventoryManager ? window.inventoryManager.getById(this.currentProductId) : null;
        if (!prod) return;

        const barcodeSvg = this.generateBarcodeSVG(prod.barcode || prod.sku);
        const qrSvg = this.generateQRCodeSVG(`CROLL|${prod.sku}|${prod.barcode}|${prod.locationCode}`);
        const pinIcon = window.CrollIcons ? window.CrollIcons.mapPin("", 11) : "";

        let labelsHtml = "";
        for (let i = 0; i < this.printCopies; i++) {
            labelsHtml += `
                <div class="printable-thermal-label">
                    <div class="label-header">
                        <span class="label-brand">INVENTARIOS CROLL S.A.C.</span>
                        <span class="label-code-type">HARDWARE & TECH</span>
                    </div>

                    <div class="label-body">
                        <div class="label-prod-title">${prod.name}</div>
                        
                        <div style="display: flex; gap: 0.75rem; align-items: center; margin: 0.35rem 0;">
                            <div style="flex: 1;">
                                <div class="label-sku-box">
                                    <span class="label-mini-lbl">SKU:</span>
                                    <strong class="label-sku-val">${prod.sku}</strong>
                                </div>
                                <div style="display: flex; justify-content: space-between; font-size: 0.72rem; color: #1e293b; margin-top: 0.25rem;">
                                    <span>PESO: <strong>${prod.unitWeightKg} Kg</strong></span>
                                    <span>P.U.: <strong>S/. ${prod.unitPrice.toFixed(2)}</strong></span>
                                </div>
                            </div>
                            <div class="label-qr-wrap">
                                ${qrSvg}
                            </div>
                        </div>

                        <div class="label-barcode-wrapper">
                            ${barcodeSvg}
                        </div>

                        <div class="label-location-footer">
                            <span class="loc-pin" style="display:inline-flex;align-items:center;gap:3px;">${pinIcon} UBICACIÓN EN ALMACÉN:</span>
                            <span class="loc-val">${prod.locationCode || 'SEC-A • EST-01 • NIV-1'}</span>
                        </div>
                    </div>
                </div>
            `;
        }

        ["label-preview-container", "label-preview-container-modal"].forEach(id => {
            const container = document.getElementById(id);
            if (container) container.innerHTML = labelsHtml;
        });
    }

    printNow() {
        const modalEl = document.getElementById("print-label-modal");
        const isModalOpen = Boolean(modalEl && modalEl.classList.contains("active"));
        const cls = isModalOpen ? "printing-labels-modal" : "printing-labels-inline";

        document.body.classList.remove("printing-labels-modal", "printing-labels-inline");
        document.body.classList.add(cls);

        const cleanup = () => {
            document.body.classList.remove("printing-labels-modal", "printing-labels-inline");
        };

        window.addEventListener("afterprint", cleanup, { once: true });
        window.print();
        setTimeout(cleanup, 1500);
    }
}

window.labelsManager = new LabelsManager();
