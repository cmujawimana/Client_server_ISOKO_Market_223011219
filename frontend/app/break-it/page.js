"use client";
import { useState } from "react";
import RequireRole from "@/components/RequireRole";
import { useAuth } from "@/components/AuthProvider";
import { API_URL, explain, ApiError } from "@/lib/api";
import { Notice } from "@/components/States";

function BreakIt() {
  const { token, profile } = useAuth();
  const [id, setId] = useState("1");
  const [json, setJson] = useState('{"price": 1}');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  async function attack(e) {
    e.preventDefault();
    setResult(null);
    let body;
    try { body = JSON.parse(json); } catch { return setResult({ parseError: true }); }
    try {
      const res = await fetch(`${API_URL}/api/listings/${id}/`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      const err = res.ok ? null : new ApiError(res.status, data?.error, data?.details);
      setResult({ status: res.status, data, friendly: err ? explain(err) : "It worked: the server accepted this change." });
    } catch {
      setResult({ status: 0, data: null, friendly: `Cannot reach ${API_URL}. Is Django running?` });
    }
  }

  const curl = `curl -i -X PATCH ${API_URL}/api/listings/${id}/ \\\n  -H "Content-Type: application/json" \\\n  -H "Authorization: Bearer ${token}" \\\n  -d '${json.replace(/'/g, "")}'`;

  return (
    <div className="wrap narrow section">
      <h1 className="page-title">Break it on purpose</h1>
      <p className="lead small">
        The seller screens hide the Edit button on other people&apos;s items, but the browser is only a suggestion.
        Anyone can send the request directly. Try to edit a listing you do not own and watch what the server says.
      </p>
      {profile?.role !== "seller" && (
        <Notice kind="info">You are logged in as a {profile?.role}. Log in as a seller to see the &quot;not your listing&quot; answer (a buyer gets a role error instead).</Notice>
      )}
      <form className="form" onSubmit={attack}>
        <div className="row2">
          <div className="field">
            <label htmlFor="bid">Listing id to attack</label>
            <input id="bid" value={id} onChange={(e) => setId(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="bjson">JSON body</label>
            <input id="bjson" value={json} onChange={(e) => setJson(e.target.value)} className="mono" />
          </div>
        </div>
        <div className="actions"><button className="btn btn-danger">Send PATCH /api/listings/{id || "?"}/</button></div>
      </form>

      {result?.parseError && <Notice kind="error">The JSON body is not valid JSON.</Notice>}
      {result && !result.parseError && (
        <div className="result">
          <p><strong>Server status:</strong> <span className={result.status >= 400 || result.status === 0 ? "code bad" : "code good"}>{result.status}</span></p>
          <pre>{JSON.stringify(result.data, null, 2)}</pre>
          <Notice kind={result.status >= 400 || result.status === 0 ? "error" : "ok"}>What the user sees: {result.friendly}</Notice>
        </div>
      )}

      <h2 className="h2s">Same attack from the terminal</h2>
      <p className="muted">No browser involved. This is the proof that the rule must live on the server.</p>
      <pre className="code">{curl}</pre>
      <button className="btn btn-ghost" onClick={() => { navigator.clipboard?.writeText(curl); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
        {copied ? "Copied" : "Copy curl command"}
      </button>
    </div>
  );
}

export default function BreakItPage() {
  return <RequireRole><BreakIt /></RequireRole>;
}
