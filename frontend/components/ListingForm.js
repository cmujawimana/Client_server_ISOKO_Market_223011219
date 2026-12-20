"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, CATEGORIES, explain, ApiError } from "@/lib/api";
import { supabase, IMAGE_BUCKET } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";
import { Notice } from "./States";

const SAMPLE_PICTURES = ["bicycle", "sofa", "phone", "books", "lamp", "sneakers", "guitar", "backpack", "kettle", "chair"];
const MAX_MB = 5;

export default function ListingForm({ listing }) {
  const editing = Boolean(listing);
  const router = useRouter();
  const { token, profile } = useAuth();
  const [form, setForm] = useState({
    title: listing?.title || "",
    category: listing?.category || "Other",
    price: listing?.price ?? "",
    description: listing?.description || "",
    image_url: listing?.image_url || "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/")) return setError("Please choose an image file (JPG, PNG, WebP).");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`That image is larger than ${MAX_MB} MB. Choose a smaller one.`);
    if (!supabase) return setError("Supabase is not set up yet, so uploads are off. Pick a sample picture below instead.");
    setUploading(true);
    try {
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${profile.user_id}/${Date.now()}-${safe}`; // folder = your user id (storage policy needs this)
      const { error: upErr } = await supabase.storage.from(IMAGE_BUCKET).upload(path, file, { contentType: file.type });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from(IMAGE_BUCKET).getPublicUrl(path);
      setForm((f) => ({ ...f, image_url: data.publicUrl }));
    } catch (err) {
      setError(`Upload failed: ${err.message}. Did you run supabase/setup.sql to create the "${IMAGE_BUCKET}" bucket?`);
    } finally {
      setUploading(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setBusy(true);
    try {
      const body = { ...form, price: form.price === "" ? "" : Number(form.price) };
      const saved = editing
        ? await api(`/api/listings/${listing.id}/`, { method: "PATCH", body, token })
        : await api("/api/listings/", { method: "POST", body, token });
      router.push(`/listings/${saved.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.details) setFieldErrors(err.details);
      setError(explain(err));
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {error && <Notice kind="error">{error}</Notice>}

      <div className="field">
        <label htmlFor="title">Title</label>
        <input id="title" value={form.title} onChange={set("title")} maxLength={120} placeholder="e.g. City commuter bicycle" />
        {fieldErrors.title && <p className="ferr">{fieldErrors.title}</p>}
      </div>

      <div className="row2">
        <div className="field">
          <label htmlFor="price">Price (RWF)</label>
          <input id="price" type="number" inputMode="decimal" min="1" step="any" value={form.price} onChange={set("price")} placeholder="50000" />
          {fieldErrors.price && <p className="ferr">{fieldErrors.price}</p>}
        </div>
        <div className="field">
          <label htmlFor="category">Category</label>
          <select id="category" value={form.category} onChange={set("category")}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
          {fieldErrors.category && <p className="ferr">{fieldErrors.category}</p>}
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" rows={4} value={form.description} onChange={set("description")} placeholder="Condition, size, why you are selling…" />
        {fieldErrors.description && <p className="ferr">{fieldErrors.description}</p>}
      </div>

      <div className="field">
        <label htmlFor="photo">Photo</label>
        <div className="upload">
          <div className="upload-preview">
            {form.image_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={form.image_url} alt="Preview of your photo" />
            ) : (
              <span className="muted">No photo yet</span>
            )}
          </div>
          <div>
            <input id="photo" type="file" accept="image/*" onChange={onFile} disabled={uploading} />
            <p className="hint">{uploading ? "Uploading…" : `JPG, PNG or WebP, up to ${MAX_MB} MB. Stored in Supabase Storage.`}</p>
            <p className="hint">Or pick a sample picture:</p>
            <div className="samples">
              {SAMPLE_PICTURES.map((n) => (
                <button
                  type="button" key={n}
                  className={form.image_url === `/images/${n}.svg` ? "sample on" : "sample"}
                  onClick={() => setForm({ ...form, image_url: `/images/${n}.svg` })}
                  aria-label={`Use the ${n} picture`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/${n}.svg`} alt="" />
                </button>
              ))}
            </div>
            {fieldErrors.image_url && <p className="ferr">{fieldErrors.image_url}</p>}
          </div>
        </div>
      </div>

      <div className="actions">
        <button className="btn btn-yellow" disabled={busy || uploading}>
          {busy ? "Saving…" : editing ? "Save changes" : "Post listing"}
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => router.back()}>Cancel</button>
      </div>
    </form>
  );
}
