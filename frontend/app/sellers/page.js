"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { EmptyState, ErrorState, Notice } from "@/components/States";
import { api, explain } from "@/lib/api";

function SellersDirectory() {
  const { token } = useAuth();
  const [sellers, setSellers] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    api("/api/sellers/", { token })
      .then((d) => setSellers(d.results))
      .catch((e) => setError(explain(e)));
  }, [token]);

  useEffect(load, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!sellers) return <div className="wrap section"><p className="muted">Loading sellers…</p></div>;

  return (
    <div className="wrap section">
      <div className="section-head">
        <h1 className="page-title">Sellers</h1>
        <Link className="btn btn-yellow" href="/">Browse all items for sale</Link>
        <p className="muted">{sellers.length} seller{sellers.length === 1 ? "" : "s"} ready to hear from you.</p>
      </div>
      {sellers.length === 0 && (
        <EmptyState title="No sellers yet" text="No one has signed up as a seller. Be the first!" />
      )}
      {sellers.length > 0 && (
        <ul className="rows">
          {sellers.map((s) => (
            <li key={s.user_id} className="rowitem">
              <div className="grow">
                <strong>{s.full_name || s.email}</strong>
                <p className="muted">{s.email} &middot; <span className={`role role-${s.role}`}>{s.role}</span></p>
              </div>
              <div className="actions">
                <a className="btn btn-dark" href={`mailto:${s.email}`}>Contact</a>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function SellersPage() {
  return <RequireRole><SellersDirectory /></RequireRole>;
}
