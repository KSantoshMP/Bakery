"use client";

import { useCallback, useEffect, useState } from "react";

/* Custom-cake enquiry inbox: every booking-form submission is mirrored
   here. Workflow: New → In touch → Booked (or Closed), plus delete. */

const STATUSES = ["new", "in-touch", "booked", "closed"];
const STATUS_LABEL = { new: "New", "in-touch": "In touch", booked: "Booked", closed: "Closed" };

const fmtPrice = n => "₹" + Number(n || 0).toLocaleString("en-IN");
const fmtDate = s =>
  new Date(s).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

export default function AdminEnquiries() {
  const [enquiries, setEnquiries] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/enquiries", { cache: "no-store" });
      if (!res.ok) throw new Error("Could not load enquiries");
      const data = await res.json();
      setEnquiries(data.enquiries || []);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(enquiry, status) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/enquiries/" + encodeURIComponent(enquiry.id), {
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

  async function remove(enquiry) {
    if (!window.confirm("Delete enquiry " + enquiry.id + "? This cannot be undone.")) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/enquiries/" + encodeURIComponent(enquiry.id), { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      await load();
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }

  const visible = (enquiries || []).filter(e => filter === "all" || e.status === filter);

  return (
    <div className="mc-page">
      <header className="mc-head">
        <div>
          <span className="eyebrow">CUSTOM CAKES</span>
          <h1>
            Enquiry <em>inbox.</em>
          </h1>
        </div>
      </header>

      {error && (
        <p className="mc-error" role="alert">
          {error}
        </p>
      )}
      {!enquiries && !error && <p className="mc-muted">Loading…</p>}

      {enquiries && (
        <>
          <div className="mc-tabs">
            {["all", ...STATUSES].map(f => (
              <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
                {f === "all" ? "All" : STATUS_LABEL[f]} (
                {f === "all" ? enquiries.length : enquiries.filter(e => e.status === f).length})
              </button>
            ))}
          </div>

          {visible.length === 0 ? (
            <p className="mc-empty">
              No {filter === "all" ? "" : STATUS_LABEL[filter].toLowerCase()} enquiries yet. Custom
              cake requests from the booking form appear here instantly.
            </p>
          ) : (
            <div className="mc-card pad0">
              <div className="mc-table-wrap">
                <table className="mc-table">
                  <thead>
                    <tr>
                      <th>Enquiry</th>
                      <th>Customer</th>
                      <th>The cake</th>
                      <th>Estimate</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map(e => (
                      <tr key={e.id}>
                        <td>
                          <b>{e.id}</b>
                          <small>{fmtDate(e.createdAt)}</small>
                        </td>
                        <td>
                          {e.customer && e.customer.name ? e.customer.name : "—"}
                          {e.customer && e.customer.phone ? <small>{e.customer.phone}</small> : null}
                        </td>
                        <td>
                          <b>
                            {e.cake.shape} · {e.cake.flavour} · {e.cake.weight}
                          </b>
                          <small>
                            {e.cake.design} finish
                            {e.cake.date ? " · for " + e.cake.date : ""}
                          </small>
                          {e.cake.message ? <small className="mc-note">“{e.cake.message}”</small> : null}
                        </td>
                        <td>
                          <b>{fmtPrice(e.estimate)}</b>
                        </td>
                        <td>
                          <span className={"mc-pill " + e.status}>{STATUS_LABEL[e.status] || e.status}</span>
                        </td>
                        <td>
                          <div className="mc-row-actions">
                            {e.status === "new" && (
                              <button className="mc-btn tiny" disabled={busy} onClick={() => setStatus(e, "in-touch")}>
                                In touch
                              </button>
                            )}
                            {(e.status === "new" || e.status === "in-touch") && (
                              <button className="mc-btn tiny" disabled={busy} onClick={() => setStatus(e, "booked")}>
                                Booked
                              </button>
                            )}
                            {e.status !== "closed" && (
                              <button className="mc-btn tiny ghost" disabled={busy} onClick={() => setStatus(e, "closed")}>
                                Close
                              </button>
                            )}
                            <button className="mc-btn tiny danger" disabled={busy} onClick={() => remove(e)}>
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
