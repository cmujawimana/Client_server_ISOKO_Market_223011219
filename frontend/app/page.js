"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CATEGORIES, USE_MOCK, explain, getListings } from "@/lib/api";
import ListingCard from "@/components/ListingCard";
import { EmptyState, ErrorState, LoadingGrid, Notice } from "@/components/States";

export default function BrowsePage() {
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ status: "loading", data: null, error: "" });

  // wait 300 ms after the last keystroke before asking the server
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedQ(q.trim()); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const load = useCallback(() => {
    setState((s) => ({ ...s, status: "loading" }));
    getListings({ page, category, q: debouncedQ })
      .then((data) => setState({ status: "ok", data, error: "" }))
      .catch((e) => setState({ status: "error", data: null, error: explain(e) }));
  }, [page, category, debouncedQ]);

  useEffect(load, [load]);

  const data = state.data;
  return (
    <>
      <section className="hero">
        <div className="wrap hero-inner">
          <div>
            <h1>Good things deserve a second owner.</h1>
            <p className="lead">Find a bicycle, a sofa or a school bag from someone nearby, then message the seller in one tap.</p>
            <label className="search">
              <span className="sr-only">Search listings</span>
              <input
                type="search"
                placeholder="Search for a bicycle, sofa, phone…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <div className="chips" role="group" aria-label="Filter by category">
              <button className={!category ? "chip on" : "chip"} onClick={() => { setCategory(""); setPage(1); }}>All</button>
              {CATEGORIES.map((c) => (
                <button key={c} className={category === c ? "chip on" : "chip"} onClick={() => { setCategory(c); setPage(1); }}>{c}</button>
              ))}
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/bicycle.svg" alt="" className="h1" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/guitar.svg" alt="" className="h2" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/sneakers.svg" alt="" className="h3" />
          </div>
        </div>
      </section>

      <section className="wrap section">
        {USE_MOCK && <Notice kind="info">Mock mode is ON: you are seeing fake data from <code>lib/mock.js</code>.</Notice>}
        <div className="section-head">
          <h2>{category || "All"} listings</h2>
          {data && <span className="muted">{data.count} {data.count === 1 ? "item" : "items"}</span>}
        </div>

        {state.status === "loading" && !data && <LoadingGrid />}
        {state.status === "error" && <ErrorState message={state.error} onRetry={load} />}
        {data && data.results.length === 0 && (
          <EmptyState
            title="Nothing matches yet"
            text={debouncedQ || category ? "Try a different word or clear the filter." : "No one has posted an item yet."}
          >
            {(debouncedQ || category) && (
              <button className="btn btn-dark" onClick={() => { setQ(""); setCategory(""); }}>Clear search and filter</button>
            )}
          </EmptyState>
        )}
        {data && data.results.length > 0 && (
          <div className={state.status === "loading" ? "grid dim" : "grid"}>
            {data.results.map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        )}

        {data && data.total_pages > 1 && (
          <nav className="pager" aria-label="Pages">
            <button className="btn btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {data.page} of {data.total_pages}</span>
            <button className="btn btn-ghost" disabled={page >= data.total_pages} onClick={() => setPage(page + 1)}>Next</button>
          </nav>
        )}
      </section>
    </>
  );
}
