"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/* The morning briefing: order/enquiry counts, confirmed revenue and the
   last admin actions — all pulled from /api/stats (session-protected). */

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/stats", { cache: "no-store" })
      .then(r => (r.ok ? r.json() : Promise.reject(new Error("Not authorised — please sign in again."))))
      .then(d => live && setStats(d))
      .catch(e => live && setError(e.message));
    return () => {
      live = false;
    };
  }, []);

  const fmt = n => "₹" + Number(n || 0).toLocaleString("en-IN");

  return (
    <div className="mc-page">
      <header className="mc-head">
        <div>
          <span className="eyebrow">STUDIO OVERVIEW</span>
          <h1>
            The morning <em>briefing.</em>
          </h1>
        </div>
        <Link className="mc-btn light" href="/admin/orders">
          Open the order book ↗
        </Link>
      </header>

      {error && (
        <p className="mc-error" role="alert">
          {error}
        </p>
      )}
      {!stats && !error && <p className="mc-muted">Loading…</p>}

      {stats && (
        <>
          <div className="mc-stats">
            <div className="mc-stat">
              <span>NEW ORDERS</span>
              <b>{stats.orders.new}</b>
              <small>awaiting confirmation</small>
            </div>
            <div className="mc-stat">
              <span>CONFIRMED</span>
              <b>{stats.orders.confirmed}</b>
              <small>in the kitchen</small>
            </div>
            <div className="mc-stat">
              <span>FULFILLED</span>
              <b>{stats.orders.fulfilled}</b>
              <small>enjoyed &amp; done</small>
            </div>
            <div className="mc-stat">
              <span>NEW ENQUIRIES</span>
              <b>{stats.enquiries.new}</b>
              <small>custom cakes to quote</small>
            </div>
          </div>

          <div className="mc-stat-wide">
            <div>
              <span>CONFIRMED REVENUE</span>
              <b>{fmt(stats.revenueEstimate)}</b>
              <small>confirmed + fulfilled orders</small>
            </div>
            <div>
              <span>PRODUCTS</span>
              <b>
                {stats.products.active}/{stats.products.total}
              </b>
              <small>active in the catalogue · storage: {stats.mode}</small>
            </div>
          </div>

          <section className="mc-card">
            <h2>Recent activity</h2>
            {stats.recentActivity && stats.recentActivity.length ? (
              <ul className="mc-activity">
                {stats.recentActivity.map((a, i) => (
                  <li key={i}>
                    <span>
                      {new Date(a.at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    <b>{a.action}</b>
                    <small>{[a.user, a.id, a.status, a.name].filter(Boolean).join(" · ")}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mc-muted">
                Nothing yet — sign-ins, product edits and order updates appear here as they happen.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}
