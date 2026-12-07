import { createFileRoute } from "@tanstack/react-router";
import ProtectedPage from "@/components/layout/ProtectedPage";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchTasks, fetchMySubmission } from "@/lib/data";
import type { Task, Submission } from "@/lib/types";
import { Calendar, Clock, FileText, CheckCircle2, AlertCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/tareas")({
  component: () => (
    <ProtectedPage roles={["student"]}>
      <StudentTasks />
    </ProtectedPage>
  ),
});

function StudentTasks() {
  const { user, token, profile } = useAuth();
  const [tasks, setTasks] = useState<(Task & { submission?: Submission })[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (user || token) load(); }, [user, token, profile?.id]);

  async function load() {
    const tasksData = await fetchTasks(token, profile) as Task[];
    const subMap = new Map<string, Submission>();
    for (const t of tasksData) {
      const sub = await fetchMySubmission(token, t.id, profile?.id) as Submission | null;
      if (sub && sub.id) { sub.task_id = t.id; subMap.set(t.id, sub); }
    }
    setTasks(tasksData.map((t) => ({ ...t, submission: subMap.get(t.id) })));
    setLoading(false);
  }

  function getStatus(task: Task & { submission?: Submission }) {
    if (task.submission) {
      if (task.submission.status === "graded") return { label: "Calificada", color: "text-emerald-400", icon: CheckCircle2 };
      return { label: "Entregada", color: "text-blue-400", icon: FileText };
    }
    if (task.deadline && new Date(task.deadline) < new Date()) {
      return { label: "Vencida", color: "text-red-400", icon: AlertCircle };
    }
    return { label: "Pendiente", color: "text-yellow-400", icon: Clock };
  }

  if (loading) return <div className="p-8 text-muted text-sm">Cargando tareas...</div>;

  return (
    <div className="p-6 md:p-8 max-w-4xl">
      <h1 className="text-3xl font-display italic text-text-primary mb-2">Tareas</h1>
      <p className="text-sm text-muted mb-8">Tareas asignadas por tus docentes</p>
      {tasks.length === 0 ? (
        <div className="text-center py-16 text-muted">
          <FileText className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p>No hay tareas disponibles</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => {
            const status = getStatus(task);
            const StatusIcon = status.icon;
            return (
              <Link key={task.id} to="/tarea/$tareaId" params={{ tareaId: task.id }}
                className="block p-5 bg-surface/30 hover:bg-surface/60 border border-stroke rounded-2xl transition-colors">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-display italic text-text-primary truncate">{task.title}</h3>
                    <p className="text-sm text-muted mt-1 line-clamp-2">{task.description}</p>
                    <div className="flex items-center gap-4 mt-3 text-xs text-muted flex-wrap">
                      {task.category && <span className="px-2 py-0.5 rounded-full bg-surface border border-stroke">{task.category}</span>}
                      {task.deadline && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(task.deadline).toLocaleDateString("es-ES")}</span>}
                      {task.max_score != null && <span>Puntaje: {task.max_score}</span>}
                    </div>
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs whitespace-nowrap ${status.color}`}>
                    <StatusIcon className="h-4 w-4" />{status.label}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
