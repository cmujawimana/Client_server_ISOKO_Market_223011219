"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";

export default function Header() {
  const { profile, session, loading, logout } = useAuth();
  const path = usePathname();
  const link = (href, label) => (
    <Link href={href} className={path === href ? "navlink active" : "navlink"}>{label}</Link>
  );
  return (
    <header className="topbar">
      <div className="wrap topbar-inner">
        <Link href="/" className="brand" aria-label="Isoko home">
          <span className="brand-tag" aria-hidden="true" />
          Isoko
        </Link>
        <nav className="nav" aria-label="Main">
          {link("/", "Browse")}
          {link("/analytics", "Stats")}
          {profile?.role === "seller" && link("/sell", "Sell an item")}
          {profile?.role === "seller" && link("/my-listings", "My listings")}
          {profile?.role === "admin" && link("/dashboard", "Admin dashboard")}
          {session && link("/sellers", "Sellers")}
          {session && link("/messages", "Messages")}
          {session && link("/break-it", "Break it")}
        </nav>
        <div className="who">
          {loading ? null : session ? (
            <>
              <span className="who-name">
                {profile?.full_name || session.user.email}
                {profile && <span className={`role role-${profile.role}`}>{profile.role}</span>}
              </span>
              <button className="btn btn-ghost" onClick={logout}>Log out</button>
            </>
          ) : (
            <Link href="/login" className="btn btn-dark">Log in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
