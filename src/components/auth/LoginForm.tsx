import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/components/auth/AuthProvider";

export default function LoginForm() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await signIn(email, password);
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
          <h2 className="text-2xl font-display italic text-text-primary">Iniciar Sesión</h2>
          <p className="text-sm text-muted mt-2">Accede a tu panel de estadística</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm">
              {error}
            </div>
          )}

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

          <div className="flex items-center justify-between">
            <label className="block text-xs text-muted uppercase tracking-wider">
              Contraseña
            </label>
            <Link to="/forgot-password" className="text-xs text-muted hover:text-text-primary transition-colors">
              ¿Olvidaste tu contraseña?
            </Link>
          </div>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 transition-colors"
            placeholder="••••••••"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-text-primary text-bg font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? "Iniciando sesión..." : "Iniciar Sesión"}
          </button>
        </form>

        <p className="text-center text-sm text-muted mt-6">
          ¿No tienes cuenta?{" "}
          <Link to="/register" className="text-text-primary hover:underline">
            Registrarse
          </Link>
        </p>
      </div>
    </div>
  );
}
