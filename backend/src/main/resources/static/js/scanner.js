/**
 * INVENTARIOS CROLL S.A. - MÓDULO DE ESCÁNER ÓPTICO 1D / 2D & CÁMARA HD (v1.2.0)
 * Motor dual: API nativa BarcodeDetector + decodificador universal puro JS Code-128 / EAN-13
 * con umbralizado adaptativo para lectura sobre pantallas de celular, etiquetas térmicas y pistolas USB.
 */

const C128_DEC_PATTERNS = [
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

const C128_PATTERN_MAP = new Map();
C128_DEC_PATTERNS.forEach((p, idx) => C128_PATTERN_MAP.set(p, idx));

// Decodificador puro JS de Code-128 (Subsets A/B/C) desde una fila de luminancia (0..255)
function decodeCode128Scanline(lumaRow) {
    const len = lumaRow.length;
    if (len < 60) return null;

    // Umbral adaptativo por ventana local (maneja reflejos de pantalla de celular)
    const win = 36;
    const prefix = new Float64Array(len + 1);
    for (let i = 0; i < len; i++) prefix[i + 1] = prefix[i] + lumaRow[i];

    const bits = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        const a = Math.max(0, i - win);
        const b = Math.min(len, i + win + 1);
        const avg = (prefix[b] - prefix[a]) / (b - a);
        bits[i] = lumaRow[i] < (avg - 8) ? 1 : 0; // 1 = barra negra, 0 = espacio blanco
    }

    // Extraer longitudes de rachas (runs)
    const runs = [];
    let cur = bits[0];
    let cnt = 1;
    for (let i = 1; i < len; i++) {
        if (bits[i] === cur) {
            cnt++;
        } else {
            runs.push({ dark: cur, len: cnt });
            cur = bits[i];
            cnt = 1;
        }
    }
    runs.push({ dark: cur, len: cnt });

    function matchSymbol(offset) {
        if (offset + 6 > runs.length || runs[offset].dark !== 1) return -1;
        let sum = 0;
        for (let k = 0; k < 6; k++) sum += runs[offset + k].len;
        if (sum < 6) return -1;
        const unit = sum / 11.0;

        let bestCode = -1;
        let bestErr = 1.65;
        // Intento exacto redondeado primero
        let key = "";
        let keySum = 0;
        for (let k = 0; k < 6; k++) {
            const w = Math.max(1, Math.min(4, Math.round(runs[offset + k].len / unit)));
            key += w;
            keySum += w;
        }
        if (keySum === 11 && C128_PATTERN_MAP.has(key)) {
            return C128_PATTERN_MAP.get(key);
        }

        // Búsqueda por distancia mínima L1 (tolerante a desenfoque de cámara)
        for (let code = 0; code <= 105; code++) {
            const pat = C128_DEC_PATTERNS[code];
            let err = 0;
            for (let k = 0; k < 6; k++) {
                err += Math.abs((runs[offset + k].len / unit) - Number(pat[k]));
                if (err >= bestErr) break;
            }
            if (err < bestErr) {
                bestErr = err;
                bestCode = code;
            }
        }
        return bestCode;
    }

    // Buscar Start A (103), Start B (104) o Start C (105)
    for (let startIdx = 0; startIdx + 18 < runs.length; startIdx++) {
        if (runs[startIdx].dark !== 1) continue;
        const startCode = matchSymbol(startIdx);
        if (startCode !== 103 && startCode !== 104 && startCode !== 105) continue;

        const codes = [startCode];
        let pos = startIdx + 6;
        let stopped = false;

        while (pos + 6 <= runs.length && codes.length < 64) {
            // Verificar patrón Stop (7 rachas sumando 13 módulos: 2331112) + validar checksum antes de cerrar
            if (codes.length >= 3 && pos + 7 <= runs.length && runs[pos].dark === 1) {
                let sSum = 0;
                for (let k = 0; k < 7; k++) sSum += runs[pos + k].len;
                const sUnit = sSum / 13.0;
                if (sUnit >= 0.6) {
                    const stopPat = "2331112";
                    let sErr = 0;
                    for (let k = 0; k < 7; k++) sErr += Math.abs((runs[pos + k].len / sUnit) - Number(stopPat[k]));
                    if (sErr < 1.35) {
                        const checkVal = codes[codes.length - 1];
                        let cSum = startCode;
                        for (let i = 1; i < codes.length - 1; i++) cSum += codes[i] * i;
                        if ((cSum % 103) === checkVal) {
                            stopped = true;
                            break;
                        }
                    }
                }
            }

            const sym = matchSymbol(pos);
            if (sym < 0 || sym > 105) break;
            codes.push(sym);
            pos += 6;
        }

        if (!stopped || codes.length < 3) continue;

        // Validar checksum módulo 103
        const checkVal = codes[codes.length - 1];
        const dataCodes = codes.slice(1, -1);
        let sum = startCode;
        for (let i = 0; i < dataCodes.length; i++) {
            sum += dataCodes[i] * (i + 1);
        }
        if ((sum % 103) !== checkVal) continue;

        // Convertir códigos a texto
        let mode = startCode === 103 ? "A" : (startCode === 105 ? "C" : "B");
        let text = "";
        for (const c of dataCodes) {
            if (c === 99) { mode = "C"; continue; }
            if (c === 100) { mode = "B"; continue; }
            if (c === 101) { mode = "A"; continue; }
            if (c >= 95) continue;
            if (mode === "C") {
                text += String(c).padStart(2, "0");
            } else {
                text += String.fromCharCode(c + 32);
            }
        }
        if (text.length >= 3) return text;
    }

    return null;
}

class BarcodeScanner {
    constructor() {
        this.videoElement = null;
        this.stream = null;
        this.audioCtx = null;
        this.isCameraActive = false;
        this.currentProductWeight = 1;
        this.detector = null;
        this.scanLoopTimer = null;
        this.canvas = null;
        this.ctx = null;
        this.lastScannedCode = "";
        this.lastScannedAt = 0;
        this.selectedDeviceId = "";
        this.isDecoding = false;
    }

    init() {
        this.videoElement = document.getElementById("scanner-video");
        const scanInput = document.getElementById("barcode-manual-input");
        if (scanInput) {
            scanInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    this.processCode(scanInput.value);
                    scanInput.value = "";
                }
            });
        }
        this.initDetector();
        window.addEventListener("beforeunload", () => this.stopCamera(true));
        this.syncCameraUI();
    }

    async initDetector() {
        const badge = document.getElementById("scanner-engine-badge");
        if ("BarcodeDetector" in window) {
            try {
                const supported = await window.BarcodeDetector.getSupportedFormats();
                const wanted = ["code_128", "qr_code", "ean_13", "ean_8", "code_39", "upc_a"]
                    .filter(f => supported.includes(f));
                if (wanted.length > 0) {
                    this.detector = new window.BarcodeDetector({ formats: wanted });
                    if (badge) badge.textContent = "Motor Óptico: Nativo HD (1D + QR) + Respaldo Code-128";
                    return;
                }
            } catch (e) {}
        }
        this.detector = null;
        if (badge) badge.textContent = "Motor Óptico: Decodificador Universal JS Code-128 + Pistola USB";
    }

    playBeep(success = true) {
        try {
            if (!this.audioCtx) {
                this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            const osc = this.audioCtx.createOscillator();
            const gain = this.audioCtx.createGain();
            osc.type = success ? "sine" : "sawtooth";
            osc.frequency.setValueAtTime(success ? 1750 : 380, this.audioCtx.currentTime);
            gain.gain.setValueAtTime(0.12, this.audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.12);
            osc.connect(gain);
            gain.connect(this.audioCtx.destination);
            osc.start();
            osc.stop(this.audioCtx.currentTime + 0.12);
        } catch (e) {}
    }

    syncCameraUI() {
        const btnStart = document.getElementById("btn-start-camera");
        const btnStop = document.getElementById("btn-stop-camera");
        const viewfinder = document.getElementById("scanner-viewfinder");
        const lbl = document.getElementById("cam-status-label");

        if (btnStart) btnStart.style.display = this.isCameraActive ? "none" : "inline-flex";
        if (btnStop) btnStop.style.display = this.isCameraActive ? "inline-flex" : "inline-flex" && "none";
        if (btnStop) btnStop.style.display = this.isCameraActive ? "inline-flex" : "none";
        if (viewfinder) viewfinder.classList.toggle("camera-inactive", !this.isCameraActive);

        if (lbl) {
            lbl.textContent = this.isCameraActive
                ? "Cámara HD Activa • Escaneando códigos Code-128 y QR en tiempo real..."
                : "Cámara apagada • Presione \"Activar visor de cámara\" o use el lector láser USB";
        }
    }

    async populateCameraSelector() {
        const sel = document.getElementById("scanner-camera-select");
        if (!sel || !navigator.mediaDevices?.enumerateDevices) return;
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const cams = devices.filter(d => d.kind === "videoinput");
            if (cams.length > 1) {
                sel.style.display = "inline-flex";
                sel.innerHTML = cams.map((c, i) =>
                    `<option value="${c.deviceId}" ${c.deviceId === this.selectedDeviceId ? "selected" : ""}>${c.label || ("Cámara " + (i + 1))}</option>`
                ).join("");
            } else {
                sel.style.display = "none";
            }
        } catch (e) {}
    }

    switchCamera(deviceId) {
        this.selectedDeviceId = deviceId;
        if (this.isCameraActive) {
            this.startCamera();
        }
    }

    stopCamera(silent = false) {
        if (this.scanLoopTimer) {
            clearInterval(this.scanLoopTimer);
            this.scanLoopTimer = null;
        }
        this.isDecoding = false;

        const wasActive = this.isCameraActive || Boolean(this.stream) || Boolean(this.videoElement && this.videoElement.srcObject);

        if (this.stream) {
            this.stream.getTracks().forEach(track => {
                try { track.stop(); } catch (e) {}
            });
            this.stream = null;
        }

        if (this.videoElement && this.videoElement.srcObject) {
            try {
                const tracks = this.videoElement.srcObject.getTracks ? this.videoElement.srcObject.getTracks() : [];
                tracks.forEach(track => {
                    try { track.stop(); } catch (e) {}
                });
                this.videoElement.pause();
            } catch (e) {}
            this.videoElement.srcObject = null;
        }

        this.isCameraActive = false;
        this.syncCameraUI();

        if (!silent && wasActive && window.app) {
            window.app.showToast("Cámara apagada correctamente.", "info");
        }
    }

    async startCamera() {
        if (!this.videoElement) {
            this.videoElement = document.getElementById("scanner-video");
        }
        if (!this.videoElement) return;

        if (this.stream || this.videoElement.srcObject) {
            this.stopCamera(true);
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.syncCameraUI();
            if (window.app) window.app.showToast("Cámara no soportada en este navegador. Use el lector láser USB.", "error");
            return;
        }

        const constraints = this.selectedDeviceId
            ? { video: { deviceId: { exact: this.selectedDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } } }
            : { video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } } };

        try {
            let stream;
            try {
                stream = await navigator.mediaDevices.getUserMedia(constraints);
            } catch (e) {
                stream = await navigator.mediaDevices.getUserMedia({ video: true });
            }

            if (!window.app || !window.app.isAuthenticated || window.app.currentView !== "scanner") {
                stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} });
                return;
            }

            this.stream = stream;
            this.videoElement.srcObject = stream;
            await this.videoElement.play().catch(() => {});
            this.isCameraActive = true;
            this.syncCameraUI();
            this.populateCameraSelector();
            this.startDecodeLoop();

            if (window.app) window.app.showToast("Visor HD activo. Enfoque el código de barras o QR.", "success");
        } catch (err) {
            this.isCameraActive = false;
            this.syncCameraUI();
            const lbl = document.getElementById("cam-status-label");
            if (lbl) lbl.textContent = "Cámara no disponible • Modo Pistola Láser USB / Entrada Manual habilitado";
            if (window.app) window.app.showToast("No se pudo acceder a la cámara. Use la pistola lectora.", "error");
        }
    }

    startDecodeLoop() {
        if (this.scanLoopTimer) clearInterval(this.scanLoopTimer);
        if (!this.canvas) {
            this.canvas = document.createElement("canvas");
            this.ctx = this.canvas.getContext("2d", { willReadFrequently: true });
        }

        this.scanLoopTimer = setInterval(async () => {
            if (!this.isCameraActive || this.isDecoding || !this.videoElement) return;
            if (this.videoElement.readyState < 2 || !this.videoElement.videoWidth) return;
            // Pausar escaneo si un modal está abierto
            if (document.querySelector(".modal-overlay.active")) return;

            this.isDecoding = true;
            try {
                let detected = null;

                // 1. Motor nativo BarcodeDetector (1D + QR)
                if (this.detector) {
                    try {
                        const results = await this.detector.detect(this.videoElement);
                        if (results && results.length > 0 && results[0].rawValue) {
                            detected = results[0].rawValue;
                        }
                    } catch (e) {}
                }

                // 2. Motor universal puro JS (Code-128 multi-línea sobre canvas HD)
                if (!detected && this.ctx) {
                    const vw = this.videoElement.videoWidth;
                    const vh = this.videoElement.videoHeight;
                    const cw = Math.min(vw, 960);
                    const ch = Math.round((vh * cw) / vw);
                    if (this.canvas.width !== cw || this.canvas.height !== ch) {
                        this.canvas.width = cw;
                        this.canvas.height = ch;
                    }
                    this.ctx.drawImage(this.videoElement, 0, 0, cw, ch);
                    const frame = this.ctx.getImageData(0, 0, cw, ch).data;

                    // Escanear 9 líneas horizontales en la franja central (25%..75% altura)
                    const rowFractions = [0.50, 0.44, 0.56, 0.38, 0.62, 0.32, 0.68, 0.26, 0.74];
                    const luma = new Uint8Array(cw);
                    for (const frac of rowFractions) {
                        const y = Math.floor(ch * frac);
                        const base = y * cw * 4;
                        for (let x = 0; x < cw; x++) {
                            const idx = base + x * 4;
                            luma[x] = (frame[idx] * 77 + frame[idx + 1] * 150 + frame[idx + 2] * 29) >> 8;
                        }
                        const hit = decodeCode128Scanline(luma);
                        if (hit) {
                            detected = hit;
                            break;
                        }
                        // Intentar también lectura invertida (180°)
                        luma.reverse();
                        const hitRev = decodeCode128Scanline(luma);
                        if (hitRev) {
                            detected = hitRev;
                            break;
                        }
                    }
                }

                if (detected) {
                    const now = Date.now();
                    if (detected !== this.lastScannedCode || (now - this.lastScannedAt) > 1800) {
                        this.lastScannedCode = detected;
                        this.lastScannedAt = now;
                        this.flashSuccessFrame();
                        this.processCode(detected);
                    }
                }
            } finally {
                this.isDecoding = false;
            }
        }, 140);
    }

    flashSuccessFrame() {
        const vf = document.getElementById("scanner-viewfinder");
        if (!vf) return;
        vf.style.borderColor = "#10b981";
        vf.style.boxShadow = "0 0 0 4px rgba(16, 185, 129, 0.35)";
        setTimeout(() => {
            vf.style.borderColor = "";
            vf.style.boxShadow = "";
        }, 550);
    }

    normalizeScannedPayload(raw) {
        const clean = String(raw || "").trim();
        if (!clean) return "";
        // Soporta payload QR estructurado: CROLL|SKU|BARCODE|LOC
        if (clean.toUpperCase().startsWith("CROLL|")) {
            const parts = clean.split("|").map(s => s.trim()).filter(Boolean);
            return parts[2] || parts[1] || clean;
        }
        return clean;
    }

    processCode(code) {
        const normalized = this.normalizeScannedPayload(code);
        if (!normalized) return;

        const product = window.inventoryManager.getByBarcodeOrSku(normalized);

        if (product) {
            this.playBeep(true);
            this.openScanResultModal(product);
        } else {
            this.playBeep(false);
            if (window.app) {
                window.app.showToast("Código no encontrado: " + normalized, "error");
                if (window.app.canManageCatalog()) {
                    window.app.openAddProductModal(normalized);
                }
            }
        }
    }

    openScanResultModal(product) {
        if (!product) return;
        const modal = document.getElementById("scan-action-modal");
        if (!modal) return;

        const setVal = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        this.currentProductWeight = product.unitWeightKg || 1;

        setVal("scan-modal-title", product.name);
        setVal("scan-modal-sku", product.sku);
        setVal("scan-modal-barcode", product.barcode);
        setVal("scan-modal-location", product.locationCode || "SEC-A • EST-01 • NIV-1");
        setVal("scan-modal-stock", (product.stockCurrent || 0) + " uds");
        setVal("scan-modal-weight", this.currentProductWeight + " kg / unidad");

        const img = document.getElementById("scan-modal-img");
        if (img) {
            img.src = (window.sanitizeImageUrl ? window.sanitizeImageUrl(product.imageUrl) : product.imageUrl);
        }

        const qtyInput = document.getElementById("scan-qty-input");
        if (qtyInput) qtyInput.value = 1;

        const guideInput = document.getElementById("scan-guide-input");
        if (guideInput) guideInput.value = "";

        const targetBarcode = document.getElementById("scan-target-barcode");
        if (targetBarcode) targetBarcode.value = product.barcode;

        this.updateModalWeightCalc(this.currentProductWeight, 1);
        if (window.app && typeof window.app.openModal === "function") {
            window.app.openModal("scan-action-modal");
        } else {
            modal.classList.add("active");
        }
    }

    handleQtyChange(val) {
        const qty = Math.max(1, parseInt(val, 10) || 1);
        this.updateModalWeightCalc(this.currentProductWeight, qty);
    }

    updateModalWeightCalc(unitWeight, qty) {
        const total = (unitWeight * qty).toFixed(2);
        const weightElem = document.getElementById("scan-modal-total-weight");
        if (weightElem) {
            weightElem.textContent = `${total} Kg (${(total / 1000).toFixed(3)} Toneladas)`;
        }
    }
}

if (typeof window !== "undefined") {
    window.decodeCode128Scanline = decodeCode128Scanline;
    window.scanner = new BarcodeScanner();
}
if (typeof module !== "undefined" && module.exports) {
    module.exports = { BarcodeScanner, decodeCode128Scanline };
}
