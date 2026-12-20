"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { api, explain, formatPrice, getListing } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { ErrorState, Notice } from "@/components/States";

export default function ListingDetail() {
  const { id } = useParams();
  const { token, profile, session, loading: authLoading } = useAuth();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [msgError, setMsgError] = useState("");
  const [sent, setSent] = useState(false);

  const load = () => {
    setError("");
    setListing(null);
    getListing(id, token).then(setListing).catch((e) => setError(explain(e)));
  };
  useEffect(() => {
    if (authLoading) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, token, authLoading]);

  async function send(e) {
    e.preventDefault();
    setSending(true);
    setMsgError("");
    try {
      await api(`/api/listings/${id}/messages/`, { method: "POST", body: { body }, token });
      setSent(true);
      setBody("");
    } catch (err) {
      setMsgError(explain(err));
    } finally {
      setSending(false);
    }
  }

  if (error)
    return (
      <div className="wrap section">
        <ErrorState message={error} onRetry={load} />
        <p><Link href="/">← Back to all listings</Link></p>
      </div>
    );
  if (!listing)
    return (
      <div className="wrap section" aria-busy="true">
        <div className="detail skeleton"><div className="detail-img" /><div className="detail-info"><div className="bar" /><div className="bar short" /></div></div>
      </div>
    );

  const isOwner = profile && profile.user_id === listing.seller_id;

  return (
    <div className="wrap section">
      <p><Link href="/">← Back to all listings</Link></p>
      <div className="detail">
        <div className="detail-img">
          {listing.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={listing.image_url} alt={listing.title} />
          ) : (
            <div className="noimg">No photo</div>
          )}
        </div>
        <div className="detail-info">
          <p className="muted">{listing.category}</p>
          <h1>{listing.title}</h1>
          <p className="big-price"><span className="price-tag">{formatPrice(listing.price)}</span></p>
          {listing.sold && <Notice kind="info">This item is marked as sold. Only you can see it.</Notice>}
          <p className="desc">{listing.description || "The seller did not add a description."}</p>
          <p className="muted">Sold by <strong>{listing.seller_name || "a seller"}</strong> · posted {new Date(listing.created_at).toLocaleDateString()}</p>

          <div className="actions">
            {isOwner ? (
              <>
                <Link className="btn btn-dark" href={`/listings/${listing.id}/edit`}>Edit listing</Link>
                <Link className="btn btn-ghost" href="/my-listings">Manage my listings</Link>
              </>
            ) : !session ? (
              <Link className="btn btn-yellow" href="/login">Log in to contact seller</Link>
            ) : profile?.role === "buyer" ? (
              <button className="btn btn-yellow" onClick={() => { setOpen(true); setSent(false); setMsgError(""); }}>Contact seller</button>
            ) : (
              <Notice kind="info">Only buyer accounts can message sellers. Sign up with a buyer account to contact this seller.</Notice>
            )}
          </div>
        </div>
      </div>

      {open && (
        <div className="overlay" role="dialog" aria-modal="true" aria-labelledby="contact-title" onClick={() => setOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 id="contact-title">Message {listing.seller_name || "the seller"}</h2>
            <p className="muted">About: {listing.title}</p>
            {sent ? (
              <>
                <Notice kind="ok">Message sent. The seller will see it in their Messages page.</Notice>
                <div className="actions"><button className="btn btn-dark" onClick={() => setOpen(false)}>Close</button></div>
              </>
            ) : (
              <form onSubmit={send}>
                {msgError && <Notice kind="error">{msgError}</Notice>}
                <div className="field">
                  <label htmlFor="msg">Your message</label>
                  <textarea id="msg" rows={4} value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000}
                    placeholder="Hello! Is this still available?" autoFocus />
                </div>
                <div className="actions">
                  <button className="btn btn-yellow" disabled={sending}>{sending ? "Sending…" : "Send message"}</button>
                  <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
