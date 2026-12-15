/**
 * INVENTARIOS CROLL S.A. - GENERADOR E IMPRESOR DE ETIQUETAS (v1.2.0)
 * Codificación real estándar ISO/IEC 15417 (Code-128B con checksum mod 103 y quiet zones)
 * y estándar ISO/IEC 18004 (QR Code con corrección Reed-Solomon Nivel M y zona de silencio 4X).
 * 100 % reconocible por smartphones Android/iOS, cámaras web y pistolas láser industriales.
 */

// Tabla oficial ISO/IEC 15417 Code-128 (valores 0..106)
const CODE128_PATTERNS = [
    "212222","222122","222221","121223","121322","131222","122213","122312","132212","221213",
    "221312","231212","112232","122132","122231","113222","123122","123221","223211","221132",
    "221231","213212","223112","312131","311222","321122","321221","312212","322112","322211",
    "212123","212321","232121","111323","131123","131321","112313","132113","132311","211313",
    "231113","231311","112133","112331","132131","113123","113321","133121","313121","211331",
    "231131","213113","213311","213131","311123","311321","331121","312113","312311","332111",
    "314111","221411","431111","111224","111422","121124","121421","141122","141221","112214",
    "112412","122114","122411","142112","142211","241211","221114","413111","241112","134111",
    "111242","121142","121241","114212","124112","124211","411212","421112","421211","212141",
    "214121","412121","111143","111341","131141","114113","114311","411113","411311","113141",
    "114131","311141","411131","211412","211214","211232","2331112"
];

// ============================================================================
// MOTOR ISO/IEC 18004 QR CODE (Byte Mode, ECC Nivel M, Versiones 1..6)
// ============================================================================
const CrollQREncoder = (() => {
    // Tablas GF(256) con polinomio primitivo 0x11D
    const EXP = new Uint8Array(512);
    const LOG = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
        EXP[i] = x;
        LOG[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11D;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return EXP[LOG[a] + LOG[b]];
    }

    function rsGeneratorPoly(ecLen) {
        let poly = [1];
        for (let i = 0; i < ecLen; i++) {
            const next = new Array(poly.length + 1).fill(0);
            const factor = EXP[i];
            for (let j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], factor);
            }
            poly = next;
        }
        return poly;
    }

    function rsCompute(data, ecLen) {
        const gen = rsGeneratorPoly(ecLen);
        const rem = new Uint8Array(ecLen);
        for (let i = 0; i < data.length; i++) {
            const factor = data[i] ^ rem[0];
            for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
            rem[ecLen - 1] = 0;
            if (factor !== 0) {
                for (let j = 0; j < ecLen; j++) {
                    rem[j] ^= gfMul(gen[j + 1], factor);
                }
            }
        }
        return Array.from(rem);
    }

    // Especificaciones ECC Nivel M para Versiones 1..6 (ISO/IEC 18004 Tabla 9)
    // [version, size, totalDataBytes, blocks, ecPerBlock, alignmentCenters]
    const VERSIONS_M = [
        { v: 1, size: 21, dataBytes: 16, blocks: 1, ecPerBlock: 10, align: [] },
        { v: 2, size: 25, dataBytes: 28, blocks: 1, ecPerBlock: 16, align: [6, 18] },
        { v: 3, size: 29, dataBytes: 44, blocks: 1, ecPerBlock: 26, align: [6, 22] },
        { v: 4, size: 33, dataBytes: 64, blocks: 2, ecPerBlock: 18, align: [6, 26] },
        { v: 5, size: 37, dataBytes: 86, blocks: 2, ecPerBlock: 24, align: [6, 30] },
        { v: 6, size: 41, dataBytes: 108, blocks: 4, ecPerBlock: 16, align: [6, 34] }
    ];

    // 15-bit BCH Format Info para ECC Nivel M (00) y máscaras 0..7 (XOR 0x5412)
    const FORMAT_INFO_M = [
        0x5412, 0x5125, 0x5E7C, 0x5B4B, 0x45F9, 0x40CE, 0x4F97, 0x4AA0
    ];

    function maskBit(maskId, r, c) {
        switch (maskId) {
            case 0: return ((r + c) % 2) === 0;
            case 1: return (r % 2) === 0;
            case 2: return (c % 3) === 0;
            case 3: return ((r + c) % 3) === 0;
            case 4: return ((Math.floor(r / 2) + Math.floor(c / 3)) % 2) === 0;
            case 5: return (((r * c) % 2) + ((r * c) % 3)) === 0;
            case 6: return ((((r * c) % 2) + ((r * c) % 3)) % 2) === 0;
            case 7: return ((((r + c) % 2) + ((r * c) % 3)) % 2) === 0;
            default: return false;
        }
    }

    function encode(text) {
        const bytes = Array.from(new TextEncoder().encode(String(text || "CROLL")));
        // Seleccionar versión mínima capaz de alojar mode(4b) + len(8b) + payload
        const spec = VERSIONS_M.find(s => (bytes.length + 2) <= s.dataBytes) || VERSIONS_M[VERSIONS_M.length - 1];
        const maxPayload = spec.dataBytes - 2;
        const payload = bytes.slice(0, maxPayload);

        // 1. Construir flujo de bits (Byte Mode = 0100)
        const bits = [];
        const pushBits = (val, len) => {
            for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
        };
        pushBits(0b0100, 4);
        pushBits(payload.length, 8);
        for (const b of payload) pushBits(b, 8);

        const totalBits = spec.dataBytes * 8;
        const termLen = Math.min(4, totalBits - bits.length);
        pushBits(0, termLen);
        while (bits.length % 8 !== 0) bits.push(0);

        const dataCodewords = [];
        for (let i = 0; i < bits.length; i += 8) {
            let v = 0;
            for (let b = 0; b < 8; b++) v = (v << 1) | bits[i + b];
            dataCodewords.push(v);
        }
        const padBytes = [0xEC, 0x11];
        let padIdx = 0;
        while (dataCodewords.length < spec.dataBytes) {
            dataCodewords.push(padBytes[padIdx % 2]);
            padIdx++;
        }

        // 2. Dividir en bloques e intercalar Data + ECC Reed-Solomon
        const dataPerBlock = Math.floor(spec.dataBytes / spec.blocks);
        const dataBlocks = [];
        const ecBlocks = [];
        for (let b = 0; b < spec.blocks; b++) {
            const slice = dataCodewords.slice(b * dataPerBlock, (b + 1) * dataPerBlock);
            dataBlocks.push(slice);
            ecBlocks.push(rsCompute(slice, spec.ecPerBlock));
        }

        const interleaved = [];
        for (let i = 0; i < dataPerBlock; i++) {
            for (let b = 0; b < spec.blocks; b++) interleaved.push(dataBlocks[b][i]);
        }
        for (let i = 0; i < spec.ecPerBlock; i++) {
            for (let b = 0; b < spec.blocks; b++) interleaved.push(ecBlocks[b][i]);
        }

        const finalBits = [];
        for (const cw of interleaved) {
            for (let bit = 7; bit >= 0; bit--) finalBits.push((cw >> bit) & 1);
        }

        // 3. Construir matriz base y mapa de funciones reservadas
        const N = spec.size;
        const mat = Array.from({ length: N }, () => new Int8Array(N).fill(-1));
        const isFunc = Array.from({ length: N }, () => new Uint8Array(N));

        const setFunc = (r, c, dark) => {
            if (r >= 0 && r < N && c >= 0 && c < N) {
                mat[r][c] = dark ? 1 : 0;
                isFunc[r][c] = 1;
            }
        };

        // Finders + separadores blancos
        const drawFinder = (r0, c0) => {
            for (let dr = -1; dr <= 7; dr++) {
                for (let dc = -1; dc <= 7; dc++) {
                    const r = r0 + dr, c = c0 + dc;
                    if (r < 0 || r >= N || c < 0 || c >= N) continue;
                    const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
                    const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
                    const inner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
                    setFunc(r, c, inOuter && (border || inner));
                }
            }
        };
        drawFinder(0, 0);
        drawFinder(0, N - 7);
        drawFinder(N - 7, 0);

        // Patrones de alineamiento (Versiones 2..6)
        for (const ar of spec.align) {
            for (const ac of spec.align) {
                if ((ar === 6 && ac === 6) || (ar === 6 && ac === N - 7) || (ar === N - 7 && ac === 6)) continue;
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
                        setFunc(ar + dr, ac + dc, dark);
                    }
                }
            }
        }

        // Patrones de sincronización (Timing)
        for (let i = 8; i < N - 8; i++) {
            setFunc(6, i, i % 2 === 0);
            setFunc(i, 6, i % 2 === 0);
        }

        // Módulo oscuro fijo
        setFunc(N - 8, 8, true);

        // Reservar áreas de información de formato
        for (let i = 0; i <= 8; i++) {
            if (!isFunc[8][i]) isFunc[8][i] = 1;
            if (!isFunc[i][8]) isFunc[i][8] = 1;
        }
        for (let i = 0; i < 8; i++) {
            isFunc[8][N - 1 - i] = 1;
            isFunc[N - 1 - i][8] = 1;
        }

        // Colocar bits en zigzag (derecha a izquierda, saltando columna 6)
        let bitIdx = 0;
        let up = true;
        for (let col = N - 1; col >= 1; col -= 2) {
            if (col === 6) col = 5;
            for (let step = 0; step < N; step++) {
                const r = up ? (N - 1 - step) : step;
                for (let dc = 0; dc < 2; dc++) {
                    const c = col - dc;
                    if (!isFunc[r][c]) {
                        mat[r][c] = bitIdx < finalBits.length ? finalBits[bitIdx++] : 0;
                    }
                }
            }
            up = !up;
        }

        // 4. Evaluar las 8 máscaras y elegir la de menor penalización ISO
        let bestMask = 0;
        let bestPenalty = Infinity;
        let bestGrid = null;

        for (let m = 0; m < 8; m++) {
            const g = mat.map((row, r) => {
                const nr = new Uint8Array(N);
                for (let c = 0; c < N; c++) {
                    nr[c] = isFunc[r][c] ? (row[c] === 1 ? 1 : 0) : (row[c] ^ (maskBit(m, r, c) ? 1 : 0));
                }
                return nr;
            });

            // Escribir 15 bits de formato (BCH)
            const fmt = FORMAT_INFO_M[m];
            for (let i = 0; i <= 5; i++) g[8][i] = (fmt >> (14 - i)) & 1;
            g[8][7] = (fmt >> 8) & 1;
            g[8][8] = (fmt >> 7) & 1;
            g[7][8] = (fmt >> 6) & 1;
            for (let i = 0; i <= 5; i++) g[5 - i][8] = (fmt >> (5 - i)) & 1;

            for (let i = 0; i < 7; i++) g[N - 1 - i][8] = (fmt >> (14 - i)) & 1;
            for (let i = 0; i < 8; i++) g[8][N - 8 + i] = (fmt >> (7 - i)) & 1;

            // Penalización simplificada (reglas 1 + 2 + balance)
            let pen = 0;
            let darkCount = 0;
            for (let r = 0; r < N; r++) {
                let run = 1;
                for (let c = 0; c < N; c++) {
                    darkCount += g[r][c];
                    if (c > 0) {
                        if (g[r][c] === g[r][c - 1]) run++;
                        else {
                            if (run >= 5) pen += 3 + (run - 5);
                            run = 1;
                        }
                    }
                    if (r < N - 1 && c < N - 1) {
                        const v = g[r][c];
                        if (v === g[r][c + 1] && v === g[r + 1][c] && v === g[r + 1][c + 1]) pen += 3;
                    }
                }
                if (run >= 5) pen += 3 + (run - 5);
            }
            const pct = (darkCount * 100) / (N * N);
            pen += Math.floor(Math.abs(pct - 50) / 5) * 10;

            if (pen < bestPenalty) {
                bestPenalty = pen;
                bestMask = m;
                bestGrid = g;
            }
        }

        return { size: N, grid: bestGrid, version: spec.v, mask: bestMask };
    }

    return { encode };
})();

class LabelsManager {
    constructor() {
        this.currentProductId = null;
        this.printCopies = 1;
        this.labelFormat = "STICKER_70x45"; // 'STICKER_70x45' | 'SHEET_A4'
    }

    populateSelectors(allProducts) {
        const esc = window.escapeHtml || (s => String(s ?? ""));
        const optionsHtml = allProducts.map(p =>
            `<option value="${esc(p.id)}" ${p.id === this.currentProductId ? "selected" : ""}>
                ${esc(p.sku)} - ${esc(p.name)} (${esc(p.locationCode || "Sin ubicación")})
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

        const target = allProducts.find(p => p.id === productId);
        this.currentProductId = target ? target.id : (this.currentProductId || allProducts[0].id);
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
        this.printCopies = Math.max(1, Math.min(50, parseInt(num, 10) || 1));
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

    // Generador REAL estándar ISO/IEC 15417 Code-128 Subset B en SVG
    generateBarcodeSVG(codeText) {
        const esc = (typeof window !== "undefined" && window.escapeHtml) || (s => String(s ?? ""));
        const clean = String(codeText || "CROLL000").replace(/[^\x20-\x7E]/g, "").trim() || "CROLL000";

        // Start Code B = 104
        const codes = [104];
        let checksum = 104;
        for (let i = 0; i < clean.length; i++) {
            const val = clean.charCodeAt(i) - 32;
            if (val >= 0 && val <= 94) {
                codes.push(val);
                checksum += val * (i + 1);
            }
        }
        codes.push(checksum % 103);
        codes.push(106); // Stop

        const quietZone = 12; // >= 10X zona de silencio obligatoria ISO
        const barHeight = 56;
        let x = quietZone;
        let barsSvg = "";

        for (const c of codes) {
            const pat = CODE128_PATTERNS[c];
            for (let i = 0; i < pat.length; i++) {
                const w = Number(pat[i]);
                if (i % 2 === 0) {
                    barsSvg += `<rect x="${x}" y="4" width="${w}" height="${barHeight}" fill="#000000"/>`;
                }
                x += w;
            }
        }

        const totalW = x + quietZone;
        const totalH = barHeight + 22;

        return `
            <svg width="100%" height="78" viewBox="0 0 ${totalW} ${totalH}" preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" style="display:block;margin:0 auto;background:#ffffff;">
                <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="#ffffff"/>
                ${barsSvg}
                <text x="${(totalW / 2).toFixed(1)}" y="${barHeight + 17}" font-family="'JetBrains Mono','Courier New',monospace" font-size="11" font-weight="700" fill="#000000" text-anchor="middle" letter-spacing="1.5">${esc(clean)}</text>
            </svg>
        `;
    }

    // Generador REAL estándar ISO/IEC 18004 QR Code (ECC-M + Quiet Zone 4X sin bordes interferentes)
    generateQRCodeSVG(dataText, pixelSize = 100) {
        const qr = CrollQREncoder.encode(dataText);
        const quiet = 4; // Zona de silencio obligatoria ISO (4 módulos)
        const total = qr.size + quiet * 2;
        let rects = "";

        for (let r = 0; r < qr.size; r++) {
            for (let c = 0; c < qr.size; c++) {
                if (qr.grid[r][c] === 1) {
                    rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="#000000"/>`;
                }
            }
        }

        return `
            <svg width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" style="display:block;background:#ffffff;border-radius:4px;">
                <rect x="0" y="0" width="${total}" height="${total}" fill="#ffffff"/>
                ${rects}
            </svg>
        `;
    }

    updatePreview() {
        const prod = window.inventoryManager ? window.inventoryManager.getById(this.currentProductId) : null;
        if (!prod) return;

        const esc = window.escapeHtml || (s => String(s ?? ""));
        const codeValue = prod.barcode || prod.sku;
        const barcodeSvg = this.generateBarcodeSVG(codeValue);
        // Codificar el código directo (13 bytes -> QR Versión 1 21x21 con módulos grandes ultra-legibles por celular)
        const qrSvg = this.generateQRCodeSVG(codeValue, 100);
        const pinIcon = window.CrollIcons ? window.CrollIcons.mapPin("", 11) : "";

        let labelsHtml = "";
        for (let i = 0; i < this.printCopies; i++) {
            labelsHtml += `
                <div class="printable-thermal-label">
                    <div class="label-header">
                        <span class="label-brand">INVENTARIOS CROLL S.A.C.</span>
                        <span class="label-code-type">ISO CODE-128 &bull; QR</span>
                    </div>

                    <div class="label-body">
                        <div class="label-prod-title">${esc(prod.name)}</div>

                        <div style="display: flex; gap: 0.75rem; align-items: center; margin: 0.35rem 0;">
                            <div style="flex: 1;">
                                <div class="label-sku-box">
                                    <span class="label-mini-lbl">SKU:</span>
                                    <strong class="label-sku-val">${esc(prod.sku)}</strong>
                                </div>
                                <div style="display: flex; justify-content: space-between; font-size: 0.74rem; color: #1e293b; margin-top: 0.25rem;">
                                    <span>PESO: <strong>${prod.unitWeightKg} Kg</strong></span>
                                    <span>P.U.: <strong>S/. ${prod.unitPrice.toFixed(2)}</strong></span>
                                </div>
                            </div>
                            <div class="label-qr-wrap" style="background:#ffffff;padding:0;flex-shrink:0;">
                                ${qrSvg}
                            </div>
                        </div>

                        <div class="label-barcode-wrapper" style="background:#ffffff;padding:4px 2px;">
                            ${barcodeSvg}
                        </div>

                        <div class="label-location-footer">
                            <span class="loc-pin" style="display:inline-flex;align-items:center;gap:3px;">${pinIcon} UBICACIÓN EN ALMACÉN:</span>
                            <span class="loc-val">${esc(prod.locationCode || "SEC-A • EST-01 • NIV-1")}</span>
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

if (typeof window !== "undefined") {
    window.CrollQREncoder = CrollQREncoder;
    window.CODE128_PATTERNS = CODE128_PATTERNS;
    window.labelsManager = new LabelsManager();
}
if (typeof module !== "undefined" && module.exports) {
    module.exports = { LabelsManager, CrollQREncoder, CODE128_PATTERNS };
}
