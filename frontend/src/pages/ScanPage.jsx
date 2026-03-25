import React, { useState } from "react";
import BarcodeScannerComponent from "react-qr-barcode-scanner";
import { apiFetch } from "../api";
import { useTranslation } from "react-i18next";

export default function ScanPage() {
  const { t } = useTranslation();
  const [result, setResult] = useState("");
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");
  const [manualCode, setManualCode] = useState("");

  async function lookup(code) {
    try {
      setError("");
      setResult(code);
      const data = await apiFetch(`/products/by-code/${encodeURIComponent(code)}`);
      setProduct(data);
    } catch (err) {
      setProduct(null);
      setError(err.message);
    }
  }

  async function submitManual(e) {
    e.preventDefault();
    if (!manualCode.trim()) return;
    await lookup(manualCode.trim());
  }

  return (
    <>
      <div className="panel">
        <h3>{t("cameraScanner")}</h3>
        <p>{t("cameraScannerHelp")}</p>
        <div style={{ maxWidth: 520 }}>
          <BarcodeScannerComponent
            width={500}
            height={320}
            onUpdate={(err, res) => {
              if (res?.text && res.text !== result) {
                lookup(res.text);
              }
            }}
          />
        </div>
      </div>

      <div className="panel">
        <h3>{t("manualLookup")}</h3>
        <form className="header-row" onSubmit={submitManual}>
          <input
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder={t("scanOrEnterCode")}
            style={{ flex: 1 }}
          />
          <button className="primary-btn" type="submit">{t("search")}</button>
        </form>
      </div>

      {result && (
        <div className="panel">
          <strong>{t("lastScannedCode")}: {result}</strong>
        </div>
      )}

      {error && <div className="error-text">{error}</div>}

      {product && (
        <div className="panel">
          <div className="header-row">
            <div>
              <h3 style={{ margin: 0 }}>{product.part_number} - {product.name}</h3>
              <div style={{ color: "#6b7280", marginTop: 6 }}>{t("barcode")}: {product.barcode || "-"}</div>
              <div style={{ color: "#6b7280" }}>{t("qrCode")}: {product.qr_code || "-"}</div>
              <div style={{ color: "#6b7280" }}>{t("machineModel")}: {product.machine_model || "-"}</div>
              <div style={{ color: "#6b7280" }}>{t("purchasePrice")}: {product.purchase_price ?? "-"}</div>
              <div style={{ color: "#6b7280" }}>{t("salePrice")}: {product.sale_price ?? "-"}</div>
            </div>
            {product.image_path && (
              <img
                src={`http://127.0.0.1:8000${product.image_path}`}
                alt="product"
                style={{ maxHeight: 160, borderRadius: 12 }}
              />
            )}
          </div>
        </div>
      )}
    </>
  );
}
