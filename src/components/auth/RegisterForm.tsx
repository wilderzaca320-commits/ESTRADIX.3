import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/components/auth/AuthProvider";
import type { UserRole } from "@/lib/types";

export default function RegisterForm() {
  const { signUp } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<UserRole>("student");
  const [teacherCode, setTeacherCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    if (role === "teacher" && !teacherCode.trim()) {
      setError("El código de docente es obligatorio");
      return;
    }

    setLoading(true);
    const result = await signUp(email, password, fullName, role, role === "teacher" ? teacherCode.trim() : undefined);
    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      navigate({ to: "/" });
    }
  }

  return (
    <div className="min-h-screen bg-bg flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <span className="relative flex h-10 w-10 items-center justify-center rounded-full">
              <span className="absolute inset-0 rounded-full accent-gradient" />
              <span className="relative flex h-[calc(100%-2px)] w-[calc(100%-2px)] items-center justify-center rounded-full bg-bg">
                <span className="font-display italic text-lg text-text-primary">E</span>
              </span>
            </span>
            <span className="font-display text-2xl italic text-text-primary">ESTARDIX</span>
          </Link>
          <h2 className="text-2xl font-display italic text-text-primary">Crear Cuenta</h2>
          <p className="text-sm text-muted mt-2">Únete a la plataforma de estadística</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
              Soy
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRole("student")}
                className={`py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                  role === "student"
                    ? "border-[#4e85bf]/60 bg-[#4e85bf]/10 text-text-primary"
                    : "border-stroke bg-surface/50 text-muted hover:border-stroke/80"
                }`}
              >
                Estudiante
              </button>
              <button
                type="button"
                onClick={() => setRole("teacher")}
                className={`py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                  role === "teacher"
                    ? "border-[#4e85bf]/60 bg-[#4e85bf]/10 text-text-primary"
                    : "border-stroke bg-surface/50 text-muted hover:border-stroke/80"
                }`}
              >
                Docente
              </button>
            </div>
          </div>

          {role === "teacher" && (
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
                Código de Docente
              </label>
              <input
                type="password"
                required
                value={teacherCode}
                onChange={(e) => setTeacherCode(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 transition-colors"
                placeholder="Solicítalo a tu institución"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
              Nombre Completo
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 transition-colors"
              placeholder="Tu nombre"
            />
          </div>

          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 transition-colors"
              placeholder="tu@email.com"
            />
          </div>

          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 transition-colors"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
              Confirmar Contraseña
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 transition-colors"
              placeholder="Repite tu contraseña"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-text-primary text-bg font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? "Creando cuenta..." : "Crear Cuenta"}
          </button>
        </form>

        <p className="text-center text-sm text-muted mt-6">
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" className="text-text-primary hover:underline">
            Iniciar Sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
