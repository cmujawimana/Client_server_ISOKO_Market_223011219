import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && key);

// If the keys are missing we export null so the site still opens (you can browse
// listings) and the login page explains what to fill in.
export const supabase = supabaseConfigured ? createClient(url, key) : null;

export const IMAGE_BUCKET = "listing-images";
