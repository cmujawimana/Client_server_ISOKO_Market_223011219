"use client";
import { useCallback, useEffect, useState } from "react";
import { api, explain } from "@/lib/api";
import { EmptyState, ErrorState } from "@/components/States";

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    api("/api/analytics/listings-per-category/").then(setData).catch((e) => setError(explain(e)));
  }, []);
  useEffect(load, [load]);
  const max = data ? Math.max(1, ...data.results.map((r) => r.count)) : 1;

  return (
    <div className="wrap narrow section">
      <h1 className="page-title">Listings per category</h1>
      <p className="lead small">Data from <code>GET /api/analytics/listings-per-category/</code>. Sold items are not counted.</p>
      {error && <ErrorState message={error} onRetry={load} />}
      {!data && !error && <p className="muted">Loading…</p>}
      {data && data.results.length === 0 && <EmptyState title="No listings yet" text="Post an item and it will appear here." />}
      {data && data.results.length > 0 && (
        <>
          <ul className="bars">
            {data.results.map((r) => (
              <li key={r.category}>
                <span className="bar-label">{r.category}</span>
                <span className="bar-track"><span className="bar-fill" style={{ width: `${(r.count / max) * 100}%` }} /></span>
                <span className="bar-n">{r.count}</span>
              </li>
            ))}
          </ul>
          <p className="muted">{data.total} items for sale in total.</p>
        </>
      )}
    </div>
  );
}
