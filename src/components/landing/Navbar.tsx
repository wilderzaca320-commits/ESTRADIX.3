import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight, LogOut } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 100);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function handleLogout() {
    signOut();
    navigate({ to: "/" });
  }

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 flex justify-center pt-4 md:pt-6 px-4 pointer-events-none">
      <div
        className={`pointer-events-auto inline-flex items-center rounded-full backdrop-blur-md border border-white/10 bg-surface/70 px-2 py-2 transition-shadow ${
          scrolled ? "shadow-md shadow-black/30" : ""
        }`}
      >
        <Link
          to="/"
          className="group relative flex items-center justify-center w-9 h-9 rounded-full"
        >
          <span className="absolute inset-0 rounded-full accent-gradient transition-transform duration-500 group-hover:rotate-180" />
          <span className="relative w-[calc(100%-3px)] h-[calc(100%-3px)] rounded-full bg-bg flex items-center justify-center transition-transform group-hover:scale-110">
            <span className="font-display italic text-[13px] text-text-primary">E</span>
          </span>
        </Link>

        <span className="hidden sm:block w-px h-5 bg-stroke mx-1" />

        {profile ? (
          <>
            <Link
              to="/"
              className="text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-muted hover:text-text-primary hover:bg-stroke/50 transition-colors"
            >
              Inicio
            </Link>
            {profile.role === "student" && (
              <>
                <Link
                  to="/tareas"
                  className="text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-muted hover:text-text-primary hover:bg-stroke/50 transition-colors"
                >
                  Tareas
                </Link>
                <Link
                  to="/recursos"
                  className="text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-muted hover:text-text-primary hover:bg-stroke/50 transition-colors"
                >
                  Recursos
                </Link>
              </>
            )}
            {profile.role === "teacher" && (
              <Link
                to="/panel-docente"
                className="text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-muted hover:text-text-primary hover:bg-stroke/50 transition-colors"
              >
                Panel Docente
              </Link>
            )}
            {profile.role === "admin" && (
              <Link
                to="/panel-admin"
                className="text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-muted hover:text-text-primary hover:bg-stroke/50 transition-colors"
              >
                Panel Admin
              </Link>
            )}

            <Link
              to="/calculator"
              className="text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-muted hover:text-text-primary hover:bg-stroke/50 transition-colors"
            >
              Calculadora
            </Link>

            <span className="hidden sm:block w-px h-5 bg-stroke mx-1" />

            <button onClick={handleLogout} className="relative group rounded-full">
              <span className="absolute -inset-[2px] rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative inline-flex items-center gap-1 bg-surface rounded-full backdrop-blur-md text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 text-text-primary">
                <LogOut className="w-3.5 h-3.5" /> Salir
              </span>
            </button>
          </>
        ) : (
          <>
            <a
              href="#work"
              className="text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-muted hover:text-text-primary hover:bg-stroke/50 transition-colors"
            >
              Módulos
            </a>

            <span className="hidden sm:block w-px h-5 bg-stroke mx-1" />

            <Link
              to="/login"
              className="text-xs sm:text-sm rounded-full px-3 sm:px-4 py-1.5 sm:py-2 text-muted hover:text-text-primary hover:bg-stroke/50 transition-colors"
            >
              Iniciar sesión
            </Link>

            <span className="hidden sm:block w-px h-5 bg-stroke mx-1" />

            <Link to="/register" className="relative group rounded-full">
              <span className="absolute -inset-[2px] rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity" />
              <span className="relative inline-flex items-center gap-1 bg-surface rounded-full backdrop-blur-md text-xs sm:text-sm px-3 sm:px-4 py-1.5 sm:py-2 text-text-primary">
                Registrarse <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
