"use client";
import Link from "next/link";
import { useAuth } from "./AuthProvider";
import { EmptyState } from "./States";

// Wrap a page in <RequireRole role="seller"> to show it only to that role.
// This is for a nicer screen only. The REAL check is in Django.
export default function RequireRole({ role, children }) {
  const { session, profile, loading } = useAuth();
  if (loading) return <div className="wrap section"><p className="muted">Checking your login…</p></div>;
  if (!session)
    return (
      <div className="wrap section">
        <EmptyState title="Log in first" text="You need an account to see this page.">
          <Link className="btn btn-dark" href="/login">Go to log in</Link>
        </EmptyState>
      </div>
    );
  if (!profile)
    return (
      <div className="wrap section">
        <EmptyState title="Cannot reach the server" text="You are logged in, but Django did not answer. Is it running on the address in .env.local?" />
      </div>
    );
  if (role && profile.role !== role)
    return (
      <div className="wrap section">
        <EmptyState title={`This page is for ${role}s`} text={`Your account is a ${profile.role} account.`}>
          <Link className="btn btn-dark" href="/">Back to browsing</Link>
        </EmptyState>
      </div>
    );
  return children;
}
