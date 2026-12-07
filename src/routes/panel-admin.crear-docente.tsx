import { createFileRoute } from "@tanstack/react-router";
import ProtectedPage from "@/components/layout/ProtectedPage";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { createTeacher } from "@/lib/data";
import { UserPlus, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/panel-admin/crear-docente")({
  component: () => (
    <ProtectedPage roles={["admin"]}>
      <CreateTeacher />
    </ProtectedPage>
  ),
});

function CreateTeacher() {
  const { token } = useAuth();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setMsg("");
    try {
      await createTeacher(token, email, password, fullName);
      setMsg("Docente creado exitosamente"); setEmail(""); setFullName(""); setPassword("");
    } catch (e: unknown) {
      setMsg("Error: " + (e instanceof Error ? e.message : "desconocido"));
    }
    setLoading(false);
  }

  return (
    <div className="p-6 md:p-8 max-w-xl">
      <h1 className="text-3xl font-display italic text-text-primary mb-2">Crear Docente</h1>
      <p className="text-sm text-muted mb-8">Registra una nueva cuenta de docente</p>
      <form onSubmit={handleSubmit} className="bg-surface/30 border border-stroke rounded-2xl p-6 space-y-4">
        {msg && (
          <div className={msg.includes("exitosamente")
            ? "p-3 rounded-xl text-sm border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 flex items-center gap-2"
            : "p-3 rounded-xl text-sm border border-red-500/30 bg-red-500/10 text-red-400"}>
            {msg.includes("exitosamente") && <CheckCircle2 className="h-4 w-4" />} {msg}
          </div>
        )}
        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1">Nombre completo *</label>
          <input required value={fullName} onChange={(e) => setFullName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60" />
        </div>
        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1">Email *</label>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60" />
        </div>
        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1">Contraseña *</label>
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6}
            className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60" />
        </div>
        <button type="submit" disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90 disabled:opacity-50">
          <UserPlus className="h-4 w-4" /> {loading ? "Creando..." : "Crear Docente"}
        </button>
      </form>
    </div>
  );
}
