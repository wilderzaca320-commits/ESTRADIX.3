import { createFileRoute } from "@tanstack/react-router";
import ProtectedPage from "@/components/layout/ProtectedPage";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchUsers, fetchUserStats, toggleUserRole } from "@/lib/data";
import type { Profile } from "@/lib/types";
import { Users, Search, Shield, UserCheck } from "lucide-react";

export const Route = createFileRoute("/panel-admin")({
  component: () => (
    <ProtectedPage roles={["admin"]}>
      <AdminUsers />
    </ProtectedPage>
  ),
});

function AdminUsers() {
  const { token } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [stats, setStats] = useState({ student: 0, teacher: 0, admin: 0 });

  useEffect(() => { load(); }, [token, roleFilter, search]);

  async function load() {
    const [u, s] = await Promise.all([
      fetchUsers(token, roleFilter || undefined, search || undefined) as Promise<Profile[]>,
      fetchUserStats(token),
    ]);
    setUsers(u);
    setStats(s);
    setLoading(false);
  }

  async function handleToggleRole(userId: string, currentRole: string) {
    const newRole = currentRole === "student" ? "teacher" : "student";
    if (!confirm(`Cambiar rol a ${newRole}?`)) return;
    await toggleUserRole(token, userId, currentRole);
    load();
  }

  if (loading) return <div className="p-8 text-muted text-sm">Cargando...</div>;

  return (
    <div className="p-6 md:p-8 max-w-4xl">
      <h1 className="text-3xl font-display italic text-text-primary mb-2">Gestión de Usuarios</h1>
      <p className="text-sm text-muted mb-6">Administra estudiantes, docentes y roles</p>
      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: "Estudiantes", count: stats.student, icon: Users },
          { label: "Docentes", count: stats.teacher, icon: Shield },
          { label: "Admins", count: stats.admin, icon: UserCheck },
        ].map((s) => (
          <div key={s.label} className="bg-surface/30 border border-stroke rounded-xl p-4 text-center">
            <s.icon className="h-5 w-5 text-muted mx-auto mb-2" />
            <p className="text-2xl font-display italic text-text-primary">{s.count}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input placeholder="Buscar por nombre..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm">
          <option value="">Todos los roles</option>
          <option value="student">Estudiantes</option>
          <option value="teacher">Docentes</option>
          <option value="admin">Admins</option>
        </select>
      </div>
      <div className="space-y-2">
        {users.map((u) => (
          <div key={u.id} className="flex items-center gap-4 p-4 bg-surface/30 border border-stroke rounded-xl">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface border border-stroke text-muted text-sm font-medium shrink-0">
              {u.full_name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-text-primary truncate">{u.full_name}</p>
              <p className="text-xs text-muted">{u.role} · {new Date(u.created_at).toLocaleDateString("es-ES")}</p>
            </div>
            {u.role !== "admin" && (
              <button onClick={() => handleToggleRole(u.id, u.role)}
                className="text-xs text-muted hover:text-text-primary px-3 py-1.5 rounded-lg hover:bg-surface/50 border border-stroke transition-colors">
                {u.role === "student" ? "Hacer docente" : "Hacer estudiante"}
              </button>
            )}
          </div>
        ))}
        {users.length === 0 && <div className="text-center py-12 text-muted"><p>No se encontraron usuarios</p></div>}
      </div>
    </div>
  );
}
