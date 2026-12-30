"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import "../admin.css";

/* Staff sign-in. Credentials live server-side (lib/credentials.js):
   the default demo pair is admin@maisoncreme.test / Cream-Admin-2026!
   and can be replaced with ADMIN_EMAIL / ADMIN_PASSWORD_HASH env vars —
   see docs/ADMIN_GUIDE.md. The login POST is rate-limited and the
   session is an HttpOnly signed cookie (never visible to JS). */

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Login failed");
        setBusy(false);
        return;
      }
      const next = new URLSearchParams(window.location.search).get("next");
      router.replace(next && next.startsWith("/admin") ? next : "/admin");
      router.refresh();
    } catch {
      setError("Network error — please try again.");
      setBusy(false);
    }
  }

  return (
    <div className="mc-login">
      <div className="mc-login-brand">
        <span className="mc-mark">✳</span>
        <h1>maison crème</h1>
        <p>BAKES &amp; CELEBRATIONS</p>
        <small>STAFF CONSOLE · BAKES &amp; ORDERS, QUIETLY MANAGED</small>
      </div>
      <form className="mc-login-card" onSubmit={submit}>
        <span className="eyebrow">ADMIN SIGN IN</span>
        <h2>Welcome back.</h2>
        <label className="mc-field">
          EMAIL
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
            autoComplete="username"
            placeholder="admin@maisoncreme.test"
          />
        </label>
        <label className="mc-field">
          PASSWORD
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            placeholder="••••••••"
          />
        </label>
        {error && (
          <p className="mc-error" role="alert">
            {error}
          </p>
        )}
        <button className="mc-btn dark full-width" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p className="mc-muted" style={{ marginTop: 18 }}>
          The default demo credentials and every configuration detail are in
          the Admin Guide (docs/ADMIN_GUIDE.md). Change them before launch.
        </p>
      </form>
    </div>
  );
}
