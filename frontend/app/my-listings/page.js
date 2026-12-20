"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { EmptyState, ErrorState, Notice } from "@/components/States";
import { api, explain, formatPrice } from "@/lib/api";

function Mine() {
  const { token } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState(null);

  const load = useCallback(() => {
    setError("");
    api("/api/my/listings/", { token }).then((d) => setItems(d.results)).catch((e) => setError(explain(e)));
  }, [token]);
  useEffect(load, [load]);

  async function toggleSold(l) {
    setNote(null);
    try {
      await api(`/api/listings/${l.id}/`, { method: "PATCH", body: { sold: !l.sold }, token });
      setNote({ kind: "ok", text: l.sold ? "Listing is visible again." : "Marked as sold. It is now hidden from buyers." });
      load();
    } catch (e) { setNote({ kind: "error", text: explain(e) }); }
  }
  async function remove(l) {
    if (!window.confirm(`Delete "${l.title}"? This cannot be undone.`)) return;
    setNote(null);
    try {
      await api(`/api/listings/${l.id}/`, { method: "DELETE", token });
      setNote({ kind: "ok", text: "Listing deleted." });
      load();
    } catch (e) { setNote({ kind: "error", text: explain(e) }); }
  }

  return (
    <div className="wrap section">
      <div className="section-head">
        <h1 className="page-title">My listings</h1>
        <Link className="btn btn-yellow" href="/sell">Sell an item</Link>
      </div>
      {note && <Notice kind={note.kind}>{note.text}</Notice>}
      {error && <ErrorState message={error} onRetry={load} />}
      {!items && !error && <p className="muted">Loading…</p>}
      {items && items.length === 0 && (
        <EmptyState title="You have not posted anything yet" text="Your first listing takes about a minute.">
          <Link className="btn btn-dark" href="/sell">Post your first item</Link>
        </EmptyState>
      )}
      {items && items.length > 0 && (
        <ul className="rows">
          {items.map((l) => (
            <li key={l.id} className={l.sold ? "rowitem sold" : "rowitem"}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.image_url ? <img src={l.image_url} alt="" /> : <div className="noimg sm">No photo</div>}
              <div className="grow">
                <Link href={`/listings/${l.id}`}><strong>{l.title}</strong></Link>
                <p className="muted">{formatPrice(l.price)} · {l.category} {l.sold && <span className="badge">Sold</span>}</p>
              </div>
              <div className="actions">
                <Link className="btn btn-ghost" href={`/listings/${l.id}/edit`}>Edit</Link>
                <button className="btn btn-ghost" onClick={() => toggleSold(l)}>{l.sold ? "Show again" : "Mark sold"}</button>
                <button className="btn btn-danger" onClick={() => remove(l)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MyListingsPage() {
  return <RequireRole role="seller"><Mine /></RequireRole>;
}
