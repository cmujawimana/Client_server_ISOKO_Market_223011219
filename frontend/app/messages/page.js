"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { EmptyState, ErrorState } from "@/components/States";
import { api, explain } from "@/lib/api";

function Inbox() {
  const { token } = useAuth();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    api("/api/messages/", { token }).then((d) => setItems(d.results)).catch((e) => setError(explain(e)));
  }, [token]);
  useEffect(load, [load]);

  return (
    <div className="wrap narrow section">
      <h1 className="page-title">Messages</h1>
      {error && <ErrorState message={error} onRetry={load} />}
      {!items && !error && <p className="muted">Loading…</p>}
      {items && items.length === 0 && (
        <EmptyState title="No messages yet" text="When a buyer contacts a seller, the conversation shows up here.">
          <Link className="btn btn-dark" href="/">Browse listings</Link>
        </EmptyState>
      )}
      {items && items.length > 0 && (
        <ul className="msgs">
          {items.map((m) => (
            <li key={m.id} className={`msg ${m.direction}`}>
              <p className="muted">
                {m.direction === "sent" ? "You wrote" : `${m.sender_name || "A buyer"} wrote`} about{" "}
                <Link href={`/listings/${m.listing_id}`}>{m.listing_title}</Link> · {new Date(m.created_at).toLocaleString()}
              </p>
              <p>{m.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function MessagesPage() {
  return <RequireRole><Inbox /></RequireRole>;
}
