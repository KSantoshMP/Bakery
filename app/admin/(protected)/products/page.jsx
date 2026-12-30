"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Trash2, X } from "lucide-react";

/* Catalogue manager: create / edit / hide / delete products through the
   validated, session-protected /api/products endpoints. The public GET
   of the catalogue is ETag + CDN cached; every mutation is audit-logged. */

const CATEGORIES = ["Cakes", "Patisserie", "Bakery"];

const BLANK = {
  id: "",
  name: "",
  category: "Cakes",
  price: "",
  tag: "New",
  note: "",
  image: "",
  gallery: "",
  active: true,
};

const fmtPrice = n => "₹" + Number(n || 0).toLocaleString("en-IN");

export default function AdminProducts() {
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      if (!res.ok) throw new Error("Could not load the catalogue");
      const data = await res.json();
      setItems(data.products || []);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function flash(message) {
    setNotice(message);
    setTimeout(() => setNotice(""), 2600);
  }

  function startNew() {
    setError("");
    setEditing({ ...BLANK });
  }

  function startEdit(p) {
    setError("");
    setEditing({
      id: p.id,
      name: p.name || "",
      category: CATEGORIES.includes(p.category) ? p.category : "Cakes",
      price: String(p.price ?? ""),
      tag: p.tag || "",
      note: p.note || "",
      image: p.image || "",
      gallery: (p.gallery || []).join("\n"),
      active: p.active !== false,
    });
  }

  function set(field, value) {
    setEditing(draft => ({ ...draft, [field]: value }));
  }

  async function save(e) {
    e.preventDefault();
    const d = editing;
    if (!d.name.trim() || !d.note.trim() || !d.category.trim() || !d.image.trim() || d.price === "") {
      setError("Name, note, category, price and image URL are all required.");
      return;
    }
    setBusy(true);
    setError("");
    const payload = {
      name: d.name,
      category: d.category,
      price: Number(d.price),
      tag: d.tag,
      note: d.note,
      image: d.image,
      gallery: String(d.gallery)
        .split(/[\n,]+/)
        .map(s => s.trim())
        .filter(Boolean),
      active: d.active !== false,
    };
    try {
      const res = await fetch(d.id ? "/api/products/" + encodeURIComponent(d.id) : "/api/products", {
        method: d.id ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Save failed");
      setEditing(null);
      flash(d.id ? "Product updated ✓" : "Product created ✓");
      await load();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  async function put(p, overrides) {
    const payload = {
      name: p.name,
      category: p.category,
      price: p.price,
      tag: p.tag,
      note: p.note,
      image: p.image,
      gallery: p.gallery || [],
      active: p.active !== false,
      ...overrides,
    };
    const res = await fetch("/api/products/" + encodeURIComponent(p.id), {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Update failed");
    return data;
  }

  async function toggleActive(p) {
    setBusy(true);
    setError("");
    try {
      await put(p, { active: p.active === false });
      flash(p.active === false ? "Product shown ✓" : "Product hidden ✓");
      await load();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  async function remove(p) {
    if (!window.confirm('Remove "' + p.name + '" from the catalogue? This cannot be undone.')) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/products/" + encodeURIComponent(p.id), { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      flash("Product removed ✓");
      await load();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  return (
    <div className="mc-page">
      <header className="mc-head">
        <div>
          <span className="eyebrow">CATALOGUE</span>
          <h1>
            Products &amp; <em>pricing.</em>
          </h1>
        </div>
        <button className="mc-btn dark" onClick={startNew}>
          <Plus size={14} /> New product
        </button>
      </header>

      {error && (
        <p className="mc-error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="mc-toast" role="status">
          {notice}
        </p>
      )}
      {!items && !error && <p className="mc-muted">Loading…</p>}

      {items && items.length === 0 && <p className="mc-empty">No products yet — create your first one.</p>}

      {items && items.length > 0 && (
        <div className="mc-card pad0">
          <div className="mc-table-wrap">
            <table className="mc-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Tag</th>
                  <th>Visible</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map(p => (
                  <tr key={p.id}>
                    <td>
                      <div className="mc-product-cell">
                        <img className="mc-thumb" src={p.image} alt="" loading="lazy" />
                        <div>
                          <b>{p.name}</b>
                          <small>
                            {p.id} · {(p.gallery || []).length} photos
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{p.category}</td>
                    <td>
                      <b>{fmtPrice(p.price)}</b>
                    </td>
                    <td>{p.tag}</td>
                    <td>
                      <button
                        className={"mc-btn tiny" + (p.active === false ? " off" : "")}
                        onClick={() => toggleActive(p)}
                        disabled={busy}
                      >
                        {p.active === false ? "Hidden" : "Shown"}
                      </button>
                    </td>
                    <td>
                      <div className="mc-row-actions">
                        <button className="mc-btn tiny" onClick={() => startEdit(p)}>
                          <Pencil size={12} /> Edit
                        </button>
                        <button className="mc-btn tiny danger" onClick={() => remove(p)} disabled={busy}>
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <div
          className="mc-modal"
          role="dialog"
          aria-modal="true"
          aria-label={editing.id ? "Edit product" : "New product"}
        >
          <form className="mc-modal-card" onSubmit={save}>
            <button type="button" className="mc-modal-close" onClick={() => setEditing(null)} aria-label="Close">
              <X size={15} />
            </button>
            <span className="eyebrow">{editing.id ? "EDIT PRODUCT" : "NEW PRODUCT"}</span>
            <h2>{editing.id ? editing.name : "Something delicious."}</h2>

            <div className="mc-form-two">
              <label className="mc-field">
                NAME
                <input value={editing.name} onChange={e => set("name", e.target.value)} maxLength={80} required />
              </label>
              <label className="mc-field">
                CATEGORY
                <select value={editing.category} onChange={e => set("category", e.target.value)}>
                  {CATEGORIES.map(c => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mc-form-two">
              <label className="mc-field">
                PRICE (₹)
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={editing.price}
                  onChange={e => set("price", e.target.value)}
                  required
                />
              </label>
              <label className="mc-field">
                TAG
                <input
                  value={editing.tag}
                  onChange={e => set("tag", e.target.value)}
                  maxLength={24}
                  placeholder="Bestseller"
                />
              </label>
            </div>

            <label className="mc-field">
              SHORT NOTE
              <input
                value={editing.note}
                onChange={e => set("note", e.target.value)}
                maxLength={200}
                placeholder="Vanilla sponge · fresh berries"
                required
              />
            </label>

            <label className="mc-field">
              MAIN IMAGE URL
              <input value={editing.image} onChange={e => set("image", e.target.value)} placeholder="https://…" required />
            </label>

            <label className="mc-field">
              EXTRA GALLERY URLS (ONE PER LINE)
              <textarea
                rows={3}
                value={editing.gallery}
                onChange={e => set("gallery", e.target.value)}
                placeholder={"https://…\nhttps://…"}
              />
            </label>

            {/^https?:\/\//i.test(editing.image) && (
              <img
                className="mc-preview"
                src={editing.image}
                alt="Preview of the main product image"
                onError={e => {
                  e.currentTarget.style.display = "none";
                }}
              />
            )}

            <label className="mc-check">
              <input type="checkbox" checked={editing.active} onChange={e => set("active", e.target.checked)} />
              Visible in the public catalogue API
            </label>

            <button className="mc-btn dark full-width" type="submit" disabled={busy}>
              {busy ? "Saving…" : editing.id ? "Save changes" : "Create product"}
            </button>
            {editing.id && (
              <small className="mc-muted" style={{ marginTop: 12, display: "block" }}>
                Product ID: {editing.id} (auto-generated; the ID never changes)
              </small>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
