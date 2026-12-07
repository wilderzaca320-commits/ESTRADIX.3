import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth } from "./AuthProvider";
import type { UserRole } from "@/lib/types";

export default function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: UserRole[] }) {
  const { profile, token, loading } = useAuth();
  const navigate = useNavigate();
  const isAuth = !!(profile || token);

  useEffect(() => {
    if (loading) return;
    if (!isAuth) { navigate({ to: "/login" }); return; }
    if (roles && profile && !roles.includes(profile.role)) { navigate({ to: "/" }); }
  }, [loading, isAuth, profile, roles, navigate]);

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center"><div className="text-muted text-sm">Cargando...</div></div>;
  if (!isAuth) return null;
  if (roles && profile && !roles.includes(profile.role)) return null;
  return <>{children}</>;
}
