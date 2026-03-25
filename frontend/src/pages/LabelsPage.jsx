import React, { useEffect, useState } from "react";
import { apiFetch } from "../api";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "qrcode.react";
import Barcode from "react-barcode";

function LabelCard({ product, t }) {
  return (
    <div className="label-card">
      <div style={{ fontWeight: 700 }}>{product.part_number}</div>
      <div>{product.name}</div>
      {product.image_path && (
        <img
          src={`http://127.0.0.1:8000${product.image_path}`}
          alt="product"
          style={{ maxHeight: 80, marginTop: 8, borderRadius: 8 }}
        />
      )}

      <div style={{ marginTop: 8 }}>
        <div style={{ fontSize: 12, color: "#6b7280" }}>{t("barcode")}</div>
        {product.barcode ? (
          <div style={{ background: "white", padding: 6, display: "inline-block" }}>
            <Barcode value={product.barcode} height={40} width={1.2} fontSize={12} margin={0} />
          </div>
        ) : (
          <div style={{ fontSize: 12, color: "#6b7280" }}>-</div>
        )}
      </div>

      <div style={{ marginTop: 8 }}>
        <div style={{ fontSize: 12, color: "#6b7280" }}>{t("qrCode")}</div>
        {product.qr_code ? (
          <div style={{ background: "white", padding: 6, display: "inline-block" }}>
            <QRCodeSVG value={product.qr_code} size={80} />
          </div>
        ) : (
          <div style={{ fontSize: 12, color: "#6b7280" }}>-</div>
        )}
      </div>
    </div>
  );
}

export default function LabelsPage() {
  const { t } = useTranslation();
  const [products, setProducts] = useState([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    apiFetch("/products").then(setProducts).catch(() => {});
  }, []);

  const filtered = products.filter((p) => {
    const q = query.toLowerCase();
    return (
      p.part_number?.toLowerCase().includes(q) ||
      p.name?.toLowerCase().includes(q) ||
      (p.barcode || "").toLowerCase().includes(q) ||
      (p.qr_code || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="panel">
      <div className="header-row">
        <h3>{t("labels")}</h3>
        <button className="secondary-btn" onClick={() => window.print()}>{t("print")}</button>
      </div>
      <input
        style={{ marginTop: 12, width: "100%" }}
        placeholder={t("searchProducts")}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <div className="label-grid" style={{ marginTop: 16 }}>
        {filtered.map((product) => <LabelCard key={product.id} product={product} t={t} />)}
      </div>
    </div>
  );
}
