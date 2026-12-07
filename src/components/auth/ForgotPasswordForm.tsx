import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { supabase, isConfigured } from "@/lib/supabase";

const SUCCESS_MSG = "Si el correo existe en nuestro sistema, te enviamos un código de recuperación.";

export default function ForgotPasswordForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!isConfigured()) {
      setError("Servicio no disponible. Verifica la configuración.");
      return;
    }
    setLoading(true);
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: undefined,
      });
      if (resetErr) {
        console.error("[forgot-password] resetPasswordForEmail error:", resetErr);
      }
    } catch (err) {
      console.error("[forgot-password] resetPasswordForEmail exception:", err);
    }
    setLoading(false);
    setSuccess(SUCCESS_MSG);
    setStep("code");
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (newPassword.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }
    if (!isConfigured()) {
      setError("Servicio no disponible. Verifica la configuración.");
      return;
    }

    setLoading(true);
    try {
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        email,
        token: code,
        type: "recovery",
      });
      if (verifyErr) {
        setError("Código incorrecto o expirado. Solicita uno nuevo.");
        setLoading(false);
        return;
      }
      if (data.session) {
        const { error: updateErr } = await supabase.auth.updateUser({ password: newPassword });
        if (updateErr) {
          setError(updateErr.message);
          setLoading(false);
          return;
        }
      }
      setLoading(false);
      setSuccess("Contraseña actualizada correctamente");
      setTimeout(() => navigate({ to: "/login" }), 2000);
    } catch (err) {
      console.error("[forgot-password] verifyOtp error:", err);
      setError("Error al verificar el código. Intenta de nuevo.");
      setLoading(false);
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
          <h2 className="text-2xl font-display italic text-text-primary">
            {step === "email" ? "Recuperar Contraseña" : "Restablecer Contraseña"}
          </h2>
          <p className="text-sm text-muted mt-2">
            {step === "email"
              ? "Ingresa tu correo para recibir un código"
              : "Ingresa el código y tu nueva contraseña"}
          </p>
        </div>

        {step === "email" ? (
          <form onSubmit={handleSendCode} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-sm">
                {success}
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

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-text-primary text-bg font-medium text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {loading ? "Enviando..." : "Enviar Código"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-sm">
                {success}
              </div>
            )}

            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
                Código de Recuperación
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                className="w-full px-4 py-3 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm text-center tracking-[0.5em] font-mono focus:outline-none focus:border-[#4e85bf]/60 transition-colors"
                placeholder="000000"
              />
            </div>

            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">
                Nueva Contraseña
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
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
              {loading ? "Cambiando..." : "Cambiar Contraseña"}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep("email");
                setCode("");
                setNewPassword("");
                setConfirmPassword("");
                setError("");
                setSuccess("");
              }}
              className="w-full py-2.5 rounded-xl border border-stroke bg-surface/50 text-muted text-sm hover:border-stroke/80 transition-colors"
            >
              Solicitar nuevo código
            </button>
          </form>
        )}

        <p className="text-center text-sm text-muted mt-6">
          ¿Recuerdas tu contraseña?{" "}
          <Link to="/login" className="text-text-primary hover:underline">
            Iniciar Sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
