"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { EmptyState, ErrorState, Notice } from "@/components/States";
import { api, explain, formatPrice } from "@/lib/api";

function AdminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState(null);
  const [listings, setListings] = useState(null);
  const [messages, setMessages] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    Promise.all([
      api("/api/admin/dashboard/", { token }),
      api("/api/admin/users/", { token }),
      api("/api/admin/listings/", { token }),
      api("/api/admin/messages/", { token }),
    ])
      .then(([s, u, l, m]) => {
        setStats(s);
        setUsers(u);
        setListings(l);
        setMessages(m);
      })
      .catch((e) => setError(explain(e)));
  }, [token]);

  useEffect(load, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats || !users || !listings || !messages)
    return <div className="wrap section"><p className="muted">Loading admin dashboard…</p></div>;

  return (
    <div className="wrap section">
      <div className="section-head">
        <h1 className="page-title">Admin dashboard</h1>
        <Link className="btn btn-ghost" href="/">Back to browsing</Link>
      </div>
      {stats && (
        <section className="cards">
          <div className="card stat">
            <h3>Users</h3>
            <div className="big">{stats.users.total}</div>
            <p className="muted">
              Sellers: {stats.users.by_role.seller} &middot; Buyers: {stats.users.by_role.buyer} &middot; Admins: {stats.users.by_role.admin}
            </p>
          </div>
          <div className="card stat">
            <h3>Listings</h3>
            <div className="big">{stats.listings.total}</div>
            <p className="muted">
              For sale: {stats.listings.active} &middot; Sold: {stats.listings.sold}
            </p>
          </div>
          <div className="card stat">
            <h3>Messages</h3>
            <div className="big">{stats.messages}</div>
            <p className="muted">Total conversations</p>
          </div>
        </section>
      )}
      <section className="grid-wrap">
        <div className="section-head">
          <h2>All sellers</h2>
          <p className="muted">{users.results.length} seller accounts</p>
        </div>
        {users.results.length === 0 && <EmptyState title="No sellers yet" text="No one has signed up as a seller." />}
        {users.results.length > 0 && (
          <ul className="rows">
            {users.results.map((u) => (
              <li key={u.user_id} className="rowitem">
                <div className="grow">
                  <strong>{u.full_name || u.email}</strong>
                  <p className="muted">{u.email} &middot; <span className={`role role-${u.role}`}>{u.role}</span></p>
                </div>
                <div className="actions">
                  <Link className="btn btn-ghost" href={`/listings/${encodeURIComponent(u.email)}`}>View items</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AdminDashboardPage() {
  return <RequireRole role="admin"><AdminDashboard /></RequireRole>;
}
