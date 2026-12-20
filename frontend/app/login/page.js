"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { Notice } from "@/components/States";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [form, setForm] = useState({ full_name: "", email: "", password: "", role: "buyer" });
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (!supabaseConfigured)
    return (
      <div className="wrap narrow section">
        <h1 className="page-title">Log in</h1>
        <Notice kind="error">
          Supabase is not connected yet. Copy <code>.env.local.example</code> to <code>.env.local</code>, paste your
          Supabase project URL and anon key, then restart <code>npm run dev</code>. You can still browse listings meanwhile.
        </Notice>
      </div>
    );

  async function onSubmit(e) {
    e.preventDefault();
    setError(""); setInfo(""); setBusy(true);
    try {
      if (mode === "signup") {
        if (!form.full_name.trim()) throw new Error("Please enter your name.");
        if (form.password.length < 6) throw new Error("Password must be at least 6 characters.");
        const { data, error: err } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: { data: { full_name: form.full_name.trim(), role: form.role } },
        });
        if (err) throw err;
        if (!data.session) {
          setInfo("Account created. Check your email and click the confirmation link, then log in.");
          setMode("login");
          return;
        }
        router.push("/");
      } else {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (err) throw err;
        router.push("/");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="wrap narrow section">
      <h1 className="page-title">{mode === "login" ? "Log in" : "Create your account"}</h1>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={mode === "login"} className={mode === "login" ? "tab on" : "tab"} onClick={() => setMode("login")}>Log in</button>
        <button role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "tab on" : "tab"} onClick={() => setMode("signup")}>Sign up</button>
      </div>
      <form className="form" onSubmit={onSubmit}>
        {info && <Notice kind="ok">{info}</Notice>}
        {error && <Notice kind="error">{error}</Notice>}
        {mode === "signup" && (
          <div className="field">
            <label htmlFor="name">Full name</label>
            <input id="name" value={form.full_name} onChange={set("full_name")} autoComplete="name" />
          </div>
        )}
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" required value={form.email} onChange={set("email")} autoComplete="email" />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" required minLength={6} value={form.password} onChange={set("password")}
            autoComplete={mode === "login" ? "current-password" : "new-password"} />
        </div>
        {mode === "signup" && (
          <fieldset className="field roles">
            <legend>I want to</legend>
            <label className={form.role === "buyer" ? "role-opt on" : "role-opt"}>
              <input type="radio" name="role" value="buyer" checked={form.role === "buyer"} onChange={set("role")} />
              <strong>Buy</strong><span>Browse items and message sellers</span>
            </label>
            <label className={form.role === "seller" ? "role-opt on" : "role-opt"}>
              <input type="radio" name="role" value="seller" checked={form.role === "seller"} onChange={set("role")} />
              <strong>Sell</strong><span>Post items, edit them, mark them sold</span>
            </label>
          </fieldset>
        )}
        <div className="actions">
          <button className="btn btn-yellow" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}</button>
        </div>
      </form>
    </div>
  );
}
