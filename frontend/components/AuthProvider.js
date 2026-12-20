"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import { api } from "@/lib/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export default function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null); // { user_id, email, full_name, role } from Django
  const [loading, setLoading] = useState(supabaseConfigured);

  const loadProfile = useCallback(async (s) => {
    if (!s) return setProfile(null);
    try {
      setProfile(await api("/api/me/", { token: s.access_token }));
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadProfile(data.session).finally(() => setLoading(false));
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      loadProfile(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  const value = { session, token: session?.access_token || null, profile, loading, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
