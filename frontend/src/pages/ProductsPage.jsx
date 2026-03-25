import React, { useEffect, useState } from "react";
import { apiFetch, getToken } from "../api";
import DataTable from "../components/DataTable";
import { useTranslation } from "react-i18next";

export default function ProductsPage() {
  const { t } = useTranslation();
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState({
    part_number: "",
    name: "",
    machine_model: "",
    purchase_price: "",
    sale_price: "",
    barcode: "",
    qr_code: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [scanCode, setScanCode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [uploadProductId, setUploadProductId] = useState("");

  function load() {
    apiFetch("/products")
      .then(setRows)
      .catch((err) => setError(err.message));
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e) {
    e.preventDefault();
    try {
      setError("");
      setMessage("");
      await apiFetch("/products/", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          purchase_price: form.purchase_price === "" ? null : Number(form.purchase_price),
          sale_price: form.sale_price === "" ? null : Number(form.sale_price),
          machine_model: form.machine_model || null,
          barcode: form.barcode || null,
          qr_code: form.qr_code || null,
        }),
      });
      setMessage(t("saved"));
      setForm({ part_number: "", name: "", machine_model: "", purchase_price: "", sale_price: "", barcode: "", qr_code: "" });
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function searchByCode(e) {
    e.preventDefault();
    try {
      setError("");
      setScanResult(await apiFetch(`/products/by-code/${encodeURIComponent(scanCode)}`));
    } catch (err) {
      setError(err.message);
      setScanResult(null);
    }
  }

  async function uploadImage(e) {
    e.preventDefault();
    try {
      setError("");
      setMessage("");
      if (!uploadProductId || !imageFile) throw new Error(t("selectProductAndImage"));
      const formData = new FormData();
      formData.append("image", imageFile);

      const response = await fetch(`http://127.0.0.1:8000/products/${uploadProductId}/upload-image`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Upload failed");

      setMessage(t("saved"));
      setUploadProductId("");
      setImageFile(null);
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="grid-two">
        <div className="panel">
          <h3>{t("products")}</h3>
          <form className="form-grid" onSubmit={submit}>
            <input placeholder={t("partNumber")} value={form.part_number} onChange={(e) => setForm({ ...form, part_number: e.target.value })} />
            <input placeholder={t("name")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input placeholder={t("machineModel")} value={form.machine_model} onChange={(e) => setForm({ ...form, machine_model: e.target.value })} />
            <input placeholder={t("purchasePrice")} value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} />
            <input placeholder={t("salePrice")} value={form.sale_price} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} />
            <input placeholder={t("barcode")} value={form.barcode} onChange={(e) => setForm({ ...form, barcode: e.target.value })} />
            <input placeholder={t("qrCode")} value={form.qr_code} onChange={(e) => setForm({ ...form, qr_code: e.target.value })} />
            <button className="primary-btn" type="submit">{t("save")}</button>
          </form>
        </div>

        <div className="panel">
          <h3>{t("scanLookup")}</h3>
          <form className="form-grid" onSubmit={searchByCode}>
            <input placeholder={t("scanOrEnterCode")} value={scanCode} onChange={(e) => setScanCode(e.target.value)} />
            <button className="primary-btn" type="submit">{t("search")}</button>
          </form>
          {scanResult && (
            <div style={{ marginTop: 12 }}>
              <strong>{scanResult.part_number} - {scanResult.name}</strong>
              <div>{t("barcode")}: {scanResult.barcode || "-"}</div>
              <div>{t("qrCode")}: {scanResult.qr_code || "-"}</div>
              {scanResult.image_path && (
                <img src={`http://127.0.0.1:8000${scanResult.image_path}`} alt="product" style={{ maxHeight: 120, marginTop: 8 }} />
              )}
            </div>
          )}
        </div>
      </div>

      <div className="panel">
        <h3>{t("uploadProductImage")}</h3>
        <form className="form-grid" onSubmit={uploadImage}>
          <select value={uploadProductId} onChange={(e) => setUploadProductId(e.target.value)}>
            <option value="">{t("product")}</option>
            {rows.map((r) => <option key={r.id} value={r.id}>{r.part_number} - {r.name}</option>)}
          </select>
          <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files[0])} />
          <button className="primary-btn" type="submit">{t("uploadImage")}</button>
        </form>
      </div>

      {error && <div className="error-text">{error}</div>}
      {message && <div className="success-text">{message}</div>}

      <div className="panel">
        <DataTable
          columns={[
            { key: "id", label: "ID" },
            { key: "part_number", label: t("partNumber") },
            { key: "name", label: t("name") },
            { key: "machine_model", label: t("machineModel") },
            { key: "barcode", label: t("barcode") },
            { key: "qr_code", label: t("qrCode") },
            { key: "purchase_price", label: t("purchasePrice") },
            { key: "sale_price", label: t("salePrice") },
            { key: "image_path", label: t("image") },
          ]}
          rows={rows}
        />
      </div>
    </>
  );
}
