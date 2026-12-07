import { Link, useNavigate } from "@tanstack/react-router";
import {
  BookOpen,
  Calculator,
  FileText,
  Home,
  LogOut,
  Settings,
  Users,
  ClipboardList,
  Upload,
  User,
  Video,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import VideoBackground from "./VideoBackground";
import type { UserRole } from "@/lib/types";

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { to: "/", label: "Inicio", icon: Home, roles: ["student", "teacher", "admin"] },
  { to: "/tareas", label: "Tareas", icon: ClipboardList, roles: ["student"] },
  { to: "/recursos", label: "Recursos", icon: BookOpen, roles: ["student"] },
  {
    to: "/calculator",
    label: "Calculadora",
    icon: Calculator,
    roles: ["student", "teacher", "admin"],
  },
  { to: "/panel-docente", label: "Mis Tareas", icon: FileText, roles: ["teacher"] },
  { to: "/panel-docente/entregas", label: "Entregas", icon: ClipboardList, roles: ["teacher"] },
  { to: "/panel-docente/estudiantes", label: "Mis Estudiantes", icon: Users, roles: ["teacher"] },
  { to: "/panel-docente/videos", label: "Videos", icon: Video, roles: ["teacher"] },
  { to: "/panel-admin", label: "Usuarios", icon: Users, roles: ["admin"] },
  { to: "/panel-admin/crear-docente", label: "Crear Docente", icon: Settings, roles: ["admin"] },
  { to: "/perfil", label: "Perfil", icon: User, roles: ["student", "teacher", "admin"] },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  const role = profile?.role ?? "student";
  const items = NAV_ITEMS.filter((n) => n.roles.includes(role));

  function handleSignOut() {
    signOut();
    navigate({ to: "/" });
  }

  return (
    <div className="min-h-screen bg-bg text-text-primary font-body relative overflow-hidden">
      <div className="absolute inset-0 z-0">
        <VideoBackground />
        <div className="absolute inset-0 bg-black/50" />
        <div className="absolute inset-0 bg-gradient-to-b from-bg/80 via-bg/40 to-bg/90" />
      </div>

      <div className="relative z-10 flex min-h-screen">
        <aside className="w-64 border-r border-stroke/50 bg-bg/60 backdrop-blur-xl flex flex-col">
          <div className="p-5 border-b border-stroke/50">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="relative flex h-9 w-9 items-center justify-center rounded-full">
                <span className="absolute inset-0 rounded-full accent-gradient" />
                <span className="relative flex h-[calc(100%-2px)] w-[calc(100%-2px)] items-center justify-center rounded-full bg-bg">
                  <span className="font-display italic text-sm text-text-primary">E</span>
                </span>
              </span>
              <div>
                <h1 className="font-display text-lg italic text-text-primary">ESTARDIX</h1>
                <p className="text-[10px] text-muted uppercase tracking-widest">{role}</p>
              </div>
            </Link>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
            {items.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted hover:text-text-primary hover:bg-surface/50 transition-colors"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="p-3 border-t border-stroke/50">
            <div className="px-3 py-2 mb-2">
              <p className="text-sm text-text-primary truncate">{profile?.full_name}</p>
              <p className="text-xs text-muted">{profile?.role}</p>
            </div>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-muted hover:text-red-400 hover:bg-surface/50 transition-colors w-full"
            >
              <LogOut className="h-4 w-4" />
              Cerrar Sesión
            </button>
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
