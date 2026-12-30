import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/token";
import { dbPersisted } from "@/lib/db";
import AdminBar from "@/components/AdminBar";
import "../admin.css";

/* Cryptographic gate for every admin page: the session cookie must carry
   a valid HMAC-SHA256 signature and be unexpired (the middleware only
   performed a presence check). Invalid → straight back to login. */

export const metadata = {
  title: "Admin — Maison Crème",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }) {
  const jar = cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  const session = token ? await verifySessionToken(token) : null;
  if (!session) redirect("/admin/login");

  return (
    <div className="mc-admin">
      <AdminBar email={session.sub} persisted={dbPersisted()} />
      <main className="mc-main">{children}</main>
    </div>
  );
}
