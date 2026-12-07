import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, isConfigured } from "@/lib/supabase";
import { api } from "@/lib/api";
import type { Profile, UserRole } from "@/lib/types";

interface AuthState {
  user: User | null;
  profile: Profile | null;
  token: string | null;
  loading: boolean;
  configured: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (email: string, password: string, fullName: string, role?: UserRole, teacherCode?: string) => Promise<{ error?: string }>;
  signOut: () => void;
  hasRole: (...roles: UserRole[]) => boolean;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

const TOKEN_KEY = "estardix_token";

function readToken(): string | null {
  if (typeof window === "undefined") return null;
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}

function writeToken(t: string) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(TOKEN_KEY, t); } catch {}
}

function clearToken() {
  if (typeof window === "undefined") return;
  try { localStorage.removeItem(TOKEN_KEY); } catch {}
}

async function fetchProfileFromBackend(token: string): Promise<Profile | null> {
  try { return await api<Profile>("/api/users/me", { token }); } catch { return null; }
}

async function backendLogin(email: string, password: string): Promise<{ token: string; profile: Profile } | null> {
  try {
    const d = await api<{ access_token: string; user_id: string; role: UserRole; full_name: string }>("/api/auth/login", { method: "POST", body: { email, password } });
    return { token: d.access_token, profile: { id: d.user_id, full_name: d.full_name, role: d.role, avatar_url: null, apellido_paterno: null, apellido_materno: null, ci: null, fecha_nacimiento: null, genero: null, telefono: null, email_contacto: null, especialidad: null, institucion: null, carrera: null, created_at: "" } };
  } catch { return null; }
}

async function backendRegister(email: string, password: string, fullName: string, role: UserRole = "student", teacherCode?: string): Promise<{ token: string; profile: Profile } | null> {
  try {
    const body: Record<string, unknown> = { email, password, full_name: fullName, role };
    if (teacherCode) body.teacher_code = teacherCode;
    const d = await api<{ access_token: string; user_id: string; role: UserRole; full_name: string }>("/api/auth/register", { method: "POST", body });
    return { token: d.access_token, profile: { id: d.user_id, full_name: d.full_name, role: d.role, avatar_url: null, apellido_paterno: null, apellido_materno: null, ci: null, fecha_nacimiento: null, genero: null, telefono: null, email_contacto: null, especialidad: null, institucion: null, carrera: null, created_at: "" } };
  } catch { return null; }
}

async function fetchSupabaseProfile(userId: string): Promise<Profile | null> {
  if (!isConfigured()) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", userId).single();
  return (data as Profile) ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const configured = isConfigured();
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    const savedToken = readToken();
    let cancelled = false;

    async function init() {
      if (configured) {
        const { data: { session } } = await supabase.auth.getSession();
        if (cancelled) return;

        setUser(session?.user ?? null);

        if (session?.user) {
          clearToken();
          setToken(null);
          const p = await fetchSupabaseProfile(session.user.id);
          if (!cancelled) { setProfile(p); setLoading(false); }
        } else if (savedToken) {
          const p = await fetchProfileFromBackend(savedToken);
          if (!cancelled) {
            if (p) { setProfile(p); setToken(savedToken); }
            else { clearToken(); }
            setLoading(false);
          }
        } else {
          setLoading(false);
        }

        supabase.auth.onAuthStateChange((_event, session) => {
          setUser(session?.user ?? null);
          if (session?.user) {
            fetchSupabaseProfile(session.user.id).then((p) => setProfile(p));
          } else {
            setProfile(null);
          }
        });
      } else if (savedToken) {
        const p = await fetchProfileFromBackend(savedToken);
        if (!cancelled) {
          if (p) { setProfile(p); setToken(savedToken); }
          else { clearToken(); }
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }

    init();
    return () => { cancelled = true; };
  }, [configured]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (configured) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const be = await backendLogin(email, password);
        if (be) {
          writeToken(be.token);
          setToken(be.token);
          setProfile(be.profile);
          return {};
        }
        return { error: error.message };
      }
      clearToken();
      setToken(null);
      return {};
    }
    const be = await backendLogin(email, password);
    if (be) {
      writeToken(be.token);
      setToken(be.token);
      setProfile(be.profile);
      return {};
    }
    return { error: "Servicio no disponible. Verifica la configuración." };
  }, [configured]);

  const signUp = useCallback(async (email: string, password: string, fullName: string, role: UserRole = "student", teacherCode?: string) => {
    if (configured) {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName, role } } });
      if (error) {
        const be = await backendRegister(email, password, fullName, role, teacherCode);
        if (be) {
          writeToken(be.token);
          setToken(be.token);
          setProfile(be.profile);
          return {};
        }
        return { error: error.message };
      }
      if (data.user) {
        await supabase.from("profiles").upsert({ id: data.user.id, full_name: fullName, role });
      }
      clearToken();
      setToken(null);
      return {};
    }
    const be = await backendRegister(email, password, fullName, role, teacherCode);
    if (be) {
      writeToken(be.token);
      setToken(be.token);
      setProfile(be.profile);
      return {};
    }
    return { error: "Servicio no disponible. Verifica la configuración." };
  }, [configured]);

  const signOut = useCallback(() => {
    if (configured) { supabase.auth.signOut().catch(() => {}); }
    clearToken();
    setUser(null);
    setProfile(null);
    setToken(null);
  }, [configured]);

  const hasRole = useCallback((...roles: UserRole[]) => profile !== null && roles.includes(profile.role), [profile]);

  const refreshProfile = useCallback(async () => {
    const currentToken = readToken();
    if (configured) {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        const p = await fetchSupabaseProfile(session.user.id);
        if (p) setProfile(p);
        return;
      }
    }
    if (currentToken) {
      const p = await fetchProfileFromBackend(currentToken);
      if (p) {
        setProfile(p);
        setToken(currentToken);
      }
    }
  }, [configured]);

  return (
    <AuthContext.Provider value={{ user, profile, token, loading, configured, signIn, signUp, signOut, hasRole, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
