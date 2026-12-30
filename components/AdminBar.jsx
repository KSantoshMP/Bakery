"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Cake,
  ClipboardList,
  MessageSquare,
  LogOut,
  Database,
  HardDrive,
} from "lucide-react";

const NAV = [
  ["Dashboard", "/admin", LayoutDashboard],
  ["Products", "/admin/products", Cake],
  ["Orders", "/admin/orders", ClipboardList],
  ["Enquiries", "/admin/enquiries", MessageSquare],
];

/* Console shell: navigation, storage-mode badge (Redis vs in-memory),
   signed-in identity and sign-out. */

export default function AdminBar({ email, persisted }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* clearing the cookie client-side is impossible (HttpOnly) — a
         failed network call just leaves the session; the API call is the
         reliable path, so still navigate away. */
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <aside className="mc-side">
      <div className="mc-side-brand">
        <span className="mc-mark">✳</span>
        <span>
          <b>maison crème</b>
          <small>ADMIN CONSOLE</small>
        </span>
      </div>

      <nav aria-label="Admin sections">
        {NAV.map(([label, href, Icon]) => {
          const active = href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
          return (
            <Link key={href} href={href} className={"mc-side-link" + (active ? " active" : "")}>
              <Icon size={15} /> {label}
            </Link>
          );
        })}
      </nav>

      <div className="mc-side-foot">
        <span
          className={"mc-pill " + (persisted ? "ok" : "warn")}
          title={
            persisted
              ? "Upstash Redis persistence is active — data survives restarts and is shared by every instance."
              : "In-memory store — configure UPSTASH_REDIS_REST_URL/TOKEN for persistence (see docs/ADMIN_GUIDE.md)."
          }
        >
          {persisted ? (
            <>
              <Database size={12} /> REDIS · PERSISTED
            </>
          ) : (
            <>
              <HardDrive size={12} /> MEMORY · VOLATILE
            </>
          )}
        </span>
        <div className="mc-side-user">
          <span>{email}</span>
          <button className="mc-side-logout" onClick={logout} disabled={busy}>
            <LogOut size={13} /> {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
        <Link href="/" className="mc-side-site">
          VIEW STOREFRONT ↗
        </Link>
      </div>
    </aside>
  );
}
