/**
 * INVENTARIOS CROLL - MÓDULO DE ESCÁNER DE CÓDIGOS DE BARRA Y CÁMARA
 */

class BarcodeScanner {
    constructor() {
        this.videoElement = null;
        this.stream = null;
        this.audioCtx = null;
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

    async startCamera() {
        if (!this.videoElement) return;
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "environment" }
            });
            this.videoElement.srcObject = this.stream;
            const lbl = document.getElementById("cam-status-label");
            if (lbl) lbl.textContent = "Cámara de Alta Precisión Activa (Enfocando Códigos)";
            if (window.app) window.app.showToast("Cámara iniciada. Apunte al código de barras.");
        } catch (err) {
            const lbl = document.getElementById("cam-status-label");
            if (lbl) lbl.textContent = "Modo Pistola Láser USB / Entrada Manual Habilitado";
            if (window.app) window.app.showToast("Cámara no disponible. Use la pistola lectora.");
        }
    }

    processCode(code) {
        if (!code || code.trim() === "") return;
        const cleanCode = code.trim();
        const product = window.inventoryManager.getByBarcodeOrSku(cleanCode);

        if (product) {
            this.playBeep(true);
            this.openScanResultModal(product);
        } else {
            this.playBeep(false);
            if (window.app) {
                window.app.showToast("Código no encontrado: " + cleanCode, "error");
                window.app.openAddProductModal(cleanCode);
            }
        }
    }

    openScanResultModal(product) {
        const modal = document.getElementById("scan-action-modal");
        if (!modal) return;

        const setVal = (id, text) => {
            const el = document.getElementById(id);
            if (el) el.textContent = text;
        };

        setVal("scan-modal-title", product.name);
        setVal("scan-modal-sku", product.sku);
        setVal("scan-modal-barcode", product.barcode);
        setVal("scan-modal-location", product.locationCode || "SEC-A • EST-01 • NIV-1");
        setVal("scan-modal-stock", (product.stockCurrent || 0) + " uds");
        setVal("scan-modal-weight", (product.unitWeightKg || 1) + " kg / unidad");
        
        const img = document.getElementById("scan-modal-img");
        if (img) img.src = product.imageUrl || "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=100&auto=format&fit=crop&q=80";

        const qtyInput = document.getElementById("scan-qty-input");
        if (qtyInput) qtyInput.value = 1;

        const targetBarcode = document.getElementById("scan-target-barcode");
        if (targetBarcode) targetBarcode.value = product.barcode;

        this.updateModalWeightCalc(product.unitWeightKg || 1, 1);
        if (window.app && typeof window.app.openModal === "function") {
            window.app.openModal("scan-action-modal");
        } else {
            modal.classList.add("active");
        }
    }

    updateModalWeightCalc(unitWeight, qty) {
        const total = (unitWeight * qty).toFixed(2);
        const weightElem = document.getElementById("scan-modal-total-weight");
        if (weightElem) {
            weightElem.textContent = `${total} Kg (${(total / 1000).toFixed(3)} Toneladas)`;
        }
    }
}

window.scanner = new BarcodeScanner();
