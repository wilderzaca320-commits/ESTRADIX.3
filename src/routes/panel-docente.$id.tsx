import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchSubmissionsForTask, gradeSubmission } from "@/lib/data";
import type { Submission, Profile } from "@/lib/types";
import { ArrowLeft, CheckCircle2, Clock, Star } from "lucide-react";

export const Route = createFileRoute("/panel-docente/$id")({
  component: TaskSubmissions,
});

function TaskSubmissions() {
  const { id } = Route.useParams();
  const { token } = useAuth();
  const [subs, setSubs] = useState<(Submission & { student?: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => { load(); }, [id, token]);

  async function load() {
    const data = await fetchSubmissionsForTask(token, id) as (Submission & { student?: Profile })[];
    setSubs(data);
    setLoading(false);
  }

  async function handleGrade(subId: string) {
    if (!score) return;
    await gradeSubmission(token, subId, Number(score), feedback.trim());
    setGradingId(null); setScore(""); setFeedback(""); load();
  }

  if (loading) return <div className="p-8 text-muted text-sm">Cargando...</div>;

  return (
    <div className="p-6 md:p-8 max-w-4xl">
      <Link to="/panel-docente" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text-primary mb-6">
        <ArrowLeft className="h-4 w-4" /> Volver
      </Link>
      <h1 className="text-3xl font-display italic text-text-primary mb-2">Entregas</h1>
      <p className="text-sm text-muted mb-8">{subs.length} entrega(s) recibida(s)</p>
      {subs.length === 0 ? (
        <div className="text-center py-16 text-muted"><p>No hay entregas aún</p></div>
      ) : (
        <div className="space-y-4">
          {subs.map((s) => (
            <div key={s.id} className="bg-surface/30 border border-stroke rounded-2xl p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-sm font-medium text-text-primary">{s.student?.full_name ?? "Estudiante"}</h3>
                  <p className="text-xs text-muted">Entregado: {new Date(s.submitted_at).toLocaleString("es-ES")}</p>
                </div>
                {s.status === "graded" ? (
                  <span className="flex items-center gap-1 text-emerald-400 text-xs"><CheckCircle2 className="h-3.5 w-3.5" /> {s.score} pts</span>
                ) : (
                  <span className="flex items-center gap-1 text-yellow-400 text-xs"><Clock className="h-3.5 w-3.5" /> Pendiente</span>
                )}
              </div>
              {s.feedback && <p className="text-xs text-muted mb-3 bg-surface/50 p-2 rounded-lg">Retroalimentación: {s.feedback}</p>}
              {gradingId === s.id ? (
                <div className="flex gap-3 items-end mt-3 flex-wrap">
                  <div><label className="block text-xs text-muted mb-1">Puntaje</label>
                    <input type="number" value={score} onChange={(e) => setScore(e.target.value)} className="w-24 px-3 py-2 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm" /></div>
                  <div className="flex-1"><label className="block text-xs text-muted mb-1">Retroalimentación</label>
                    <input value={feedback} onChange={(e) => setFeedback(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm" /></div>
                  <button onClick={() => handleGrade(s.id)} className="px-4 py-2 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90">Calificar</button>
                  <button onClick={() => setGradingId(null)} className="px-4 py-2 rounded-xl border border-stroke text-muted text-sm hover:text-text-primary">Cancelar</button>
                </div>
              ) : (
                <button onClick={() => setGradingId(s.id)} className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-text-primary mt-2">
                  <Star className="h-3.5 w-3.5" /> Calificar
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
