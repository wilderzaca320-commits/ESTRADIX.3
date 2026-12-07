import { useAuth } from "@/components/auth/AuthProvider";
import AppLayout from "@/components/layout/AppLayout";
import { useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

export default function ProtectedPage({
  children,
  roles,
}: {
  children: React.ReactNode;
  roles?: ("student" | "teacher" | "admin")[];
}) {
  const { profile, token, loading, configured } = useAuth();
  const navigate = useNavigate();
  const isAuth = !!(profile || token);

  useEffect(() => {
    if (loading) return;
    if (!isAuth) {
      navigate({ to: "/login" });
      return;
    }
    if (roles && profile && !roles.includes(profile.role)) {
      navigate({ to: "/" });
    }
  }, [loading, isAuth, profile, roles, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center">
        <div className="text-muted text-sm">Cargando...</div>
      </div>
    );
  }
  if (!isAuth) return null;
  if (roles && profile && !roles.includes(profile.role)) return null;

  return <AppLayout>{children}</AppLayout>;
}
