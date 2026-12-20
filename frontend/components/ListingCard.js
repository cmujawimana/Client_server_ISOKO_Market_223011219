import Link from "next/link";
import { formatPrice } from "@/lib/api";

export default function ListingCard({ listing }) {
  return (
    <Link href={`/listings/${listing.id}`} className="card">
      <div className="card-img">
        {listing.image_url ? (
          // plain <img> keeps this working for local files AND Supabase Storage URLs
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.image_url} alt={listing.title} loading="lazy" />
        ) : (
          <div className="noimg">No photo</div>
        )}
        <span className="price-tag">{formatPrice(listing.price)}</span>
      </div>
      <div className="card-body">
        <h3>{listing.title}</h3>
        <p className="muted">{listing.category} · {listing.seller_name || "Seller"}</p>
      </div>
    </Link>
  );
}
