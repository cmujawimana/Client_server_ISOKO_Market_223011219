"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import RequireRole from "@/components/RequireRole";
import ListingForm from "@/components/ListingForm";
import { useAuth } from "@/components/AuthProvider";
import { ErrorState } from "@/components/States";
import { explain, getListing } from "@/lib/api";

function Editor() {
  const { id } = useParams();
  const { token, profile } = useAuth();
  const [listing, setListing] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getListing(id, token).then(setListing).catch((e) => setError(explain(e)));
  }, [id, token]);

  if (error) return <div className="wrap section"><ErrorState message={error} /></div>;
  if (!listing) return <div className="wrap section"><p className="muted">Loading…</p></div>;
  if (listing.seller_id !== profile.user_id)
    return <div className="wrap section"><ErrorState message="You can only edit your own listings." /></div>;
  return (
    <div className="wrap narrow section">
      <h1 className="page-title">Edit listing</h1>
      <ListingForm listing={listing} />
    </div>
  );
}

export default function EditPage() {
  return <RequireRole role="seller"><Editor /></RequireRole>;
}
