// All talking to Django happens here, in one place.
import { MOCK_LISTINGS } from "./mock";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "true";

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details || null;
  }
}

/**
 * Call the Django API.  Pass `token` to send the Supabase access token.
 * Throws ApiError with the status code and the server's message.
 */
export async function api(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, `Cannot reach the server at ${API_URL}. Is Django running?`);
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }
  if (!res.ok) {
    throw new ApiError(res.status, data?.error || `Request failed (${res.status})`, data?.details);
  }
  return data;
}

export function getListings({ page = 1, pageSize = 8, category = "", q = "" } = {}) {
  if (USE_MOCK) {
    return Promise.resolve({
      count: MOCK_LISTINGS.length, page: 1, page_size: pageSize, total_pages: 1, results: MOCK_LISTINGS,
    });
  }
  const p = new URLSearchParams({ page, page_size: pageSize });
  if (category) p.set("category", category);
  if (q) p.set("q", q);
  return api(`/api/listings/?${p}`);
}

export function getListing(id, token) {
  if (USE_MOCK) {
    const found = MOCK_LISTINGS.find((l) => String(l.id) === String(id));
    return found ? Promise.resolve(found) : Promise.reject(new ApiError(404, "Mock listing not found."));
  }
  return api(`/api/listings/${id}/`, { token });
}

export const formatPrice = (n) => `RWF ${Math.round(Number(n)).toLocaleString("en-US")}`;

export const CATEGORIES = ["Electronics", "Furniture", "Clothing", "Books", "Home", "Sports", "Music", "Other"];

// Friendly text for errors the user may see.
export function explain(err) {
  if (!(err instanceof ApiError)) return "Something went wrong. Please try again.";
  if (err.status === 0) return err.message;
  if (err.status === 401) return "Please log in to do this.";
  if (err.status === 403) return err.message || "You are not allowed to do this.";
  if (err.status === 404) return err.message || "We could not find that.";
  if (err.status === 400 && err.details) return Object.values(err.details).join(" ");
  return err.message;
}
