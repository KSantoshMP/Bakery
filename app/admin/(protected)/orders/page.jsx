"use client";

import { useCallback, useEffect, useState } from "react";

/* Order book: every bag a customer sends to WhatsApp is mirrored here.
   Workflow: New → Confirmed → Fulfilled (or Cancelled), plus delete. */

const STATUSES = ["new", "confirmed", "fulfilled", "cancelled"];
const STATUS_LABEL = { new: "New", confirmed: "Confirmed", fulfilled: "Fulfilled", cancelled: "Cancelled" };

const fmtPrice = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const fmtDate = s =>
  new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function AdminOrders() {
  const [orders, setOrders] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (!res.ok) throw new Error("Could not load orders");
      const data = await res.json();
      setOrders(data.orders || []);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(order, status) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders/" + encodeURIComponent(order.id), {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Update failed");
      await load();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }

  async function remove(order) {
    if (!window.confirm("Delete order " + order.id + "? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/orders/" + encodeURIComponent(order.id), { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      await load();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }

  const visible = (orders || []).filter(o => filter === "all" || o.status === filter);

  return (
    <div className="mc-page">
      <header className="mc-head">
        <div>
          <span className="eyebrow">ORDER BOOK</span>
          <h1>
            Today&rsquo;s <em>orders.</em>
          </h1>
        </div>
      </header>

      {error && (
        <p className="mc-error" role="alert">
          {error}
        </p>
      )}
      {!orders && !error && <p className="mc-muted">Loading…</p>}

      {orders && (
        <>
          <div className="mc-tabs">
            {["all", ...STATUSES].map(f => (
              <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
                {f === "all" ? "All" : STATUS_LABEL[f]} (
                {f === "all" ? orders.length : orders.filter(o => o.status === f).length})
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="mc-empty">
              No {filter === "all" ? "" : STATUS_LABEL[filter].toLowerCase()} orders yet. Bags sent
              from the cart page appear here instantly.
            </p>
          ) : (
            <div className="mc-card pad0">
              <div className="mc-table-wrap">
                <table className="mc-table">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Items</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map(o => (
                      <tr key={o.id}>
                        <td>
                          <b>{o.id}</b>
                          <small>
                            {fmtDate(o.createdAt)} · {o.source || "web"}
                          </small>
                        </td>
                        <td>
                          {o.customer && o.customer.name ? o.customer.name : "—"}
                          {o.customer && o.customer.phone ? <small>{o.customer.phone}</small> : null}
                        </td>
                        <td>
                          <ul className="mc-items">
                            {(o.items || []).map((it, i) => (
                              <li key={i}>
                                {it.name} × {it.qty}
                              </li>
                            ))}
                          </ul>
                          {o.message ? <small className="mc-note">“{o.message}”</small> : null}
                        </td>
                        <td>
                          <b>{fmtPrice(o.total)}</b>
                        </td>
                        <td>
                          <span className={"mc-pill " + o.status}>{STATUS_LABEL[o.status] || o.status}</span>
                        </td>
                        <td>
                          <div className="mc-row-actions">
                            {o.status === "new" && (
                              <button className="mc-btn tiny" disabled={busy} onClick={() => setStatus(o, "confirmed")}>
                                Confirm
                              </button>
                            )}
                            {o.status === "confirmed" && (
                              <button className="mc-btn tiny" disabled={busy} onClick={() => setStatus(o, "fulfilled")}>
                                Fulfilled
                              </button>
                            )}
                            {(o.status === "new" || o.status === "confirmed") && (
                              <button
                                className="mc-btn tiny ghost"
                                disabled={busy}
                                onClick={() => setStatus(o, "cancelled")}
                              >
                                Cancel
                              </button>
                            )}
                            <button className="mc-btn tiny danger" disabled={busy} onClick={() => remove(o)}>
                              Delete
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
        </>
      )}
    </div>
  );
}
