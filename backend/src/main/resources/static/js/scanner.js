/**
 * INVENTARIOS CROLL - MÓDULO DE ESCÁNER DE CÓDIGOS DE BARRA Y CÁMARA
 * Incluye encendido/apagado limpio de MediaStreamTracks y protección contra fugas de cámara.
 */

class BarcodeScanner {
    constructor() {
        this.videoElement = null;
        this.stream = null;
        this.audioCtx = null;
        this.isCameraActive = false;
        this.currentProductWeight = 1;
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
        window.addEventListener("beforeunload", () => this.stopCamera(true));
        this.syncCameraUI();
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
        if (btnStop) btnStop.style.display = this.isCameraActive ? "inline-flex" : "none";
        if (viewfinder) viewfinder.classList.toggle("camera-inactive", !this.isCameraActive);

        if (lbl) {
            lbl.textContent = this.isCameraActive
                ? "Cámara de Alta Precisión Activa (Enfocando Códigos)"
                : "Cámara apagada • Presione \"Activar visor de cámara\" o use el lector láser USB";
        }
    }

    stopCamera(silent = false) {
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

        // Liberar cualquier stream previo antes de solicitar uno nuevo
        if (this.stream || this.videoElement.srcObject) {
            this.stopCamera(true);
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            this.syncCameraUI();
            if (window.app) window.app.showToast("Cámara no soportada en este navegador. Use el lector láser USB.", "error");
            return;
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: "environment" }
            });

            // Protección contra condición de carrera: si salió del escáner o cerró sesión mientras se abría
            if (!window.app || !window.app.isAuthenticated || window.app.currentView !== "scanner") {
                stream.getTracks().forEach(t => {
                    try { t.stop(); } catch (e) {}
                });
                return;
            }

            this.stream = stream;
            this.videoElement.srcObject = stream;
            this.isCameraActive = true;
            this.syncCameraUI();
            if (window.app) window.app.showToast("Cámara activada. Apunte al código de barras.", "success");
        } catch (err) {
            this.isCameraActive = false;
            this.syncCameraUI();
            const lbl = document.getElementById("cam-status-label");
            if (lbl) lbl.textContent = "Cámara no disponible • Modo Pistola Láser USB / Entrada Manual habilitado";
            if (window.app) window.app.showToast("No se pudo acceder a la cámara. Use la pistola lectora.", "error");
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

        this.currentProductWeight = product.unitWeightKg || 1;

        setVal("scan-modal-title", product.name);
        setVal("scan-modal-sku", product.sku);
        setVal("scan-modal-barcode", product.barcode);
        setVal("scan-modal-location", product.locationCode || "SEC-A • EST-01 • NIV-1");
        setVal("scan-modal-stock", (product.stockCurrent || 0) + " uds");
        setVal("scan-modal-weight", this.currentProductWeight + " kg / unidad");

        const img = document.getElementById("scan-modal-img");
        if (img) img.src = product.imageUrl || "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=100&auto=format&fit=crop&q=80";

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

window.scanner = new BarcodeScanner();
