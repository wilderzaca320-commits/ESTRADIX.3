import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchAllSubmissions, gradeSubmission } from "@/lib/data";
import type { Submission, Profile, Task } from "@/lib/types";
import { CheckCircle2, Clock, Star } from "lucide-react";

export const Route = createFileRoute("/panel-docente/entregas")({
  component: AllSubmissions,
});

function AllSubmissions() {
  const { user, token, profile } = useAuth();
  const [subs, setSubs] = useState<(Submission & { student?: Profile; task?: Task })[]>([]);
  const [loading, setLoading] = useState(true);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => { if (user || token) load(); }, [user, token, profile?.id]);

  async function load() {
    const data = await fetchAllSubmissions(token, profile?.id) as (Submission & { student?: Profile; task?: Task })[];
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
      <h1 className="text-3xl font-display italic text-text-primary mb-2">Entregas Recibidas</h1>
      <p className="text-sm text-muted mb-8">{subs.length} entrega(s) en total</p>
      {subs.length === 0 ? (
        <div className="text-center py-16 text-muted"><p>No hay entregas</p></div>
      ) : (
        <div className="space-y-3">
          {subs.map((s) => (
            <div key={s.id} className="bg-surface/30 border border-stroke rounded-2xl p-5">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="text-sm font-medium text-text-primary">{s.student?.full_name}</h3>
                  <p className="text-xs text-muted">Tarea: {s.task?.title} · {new Date(s.submitted_at).toLocaleString("es-ES")}</p>
                </div>
                {s.status === "graded" ? (
                  <span className="flex items-center gap-1 text-emerald-400 text-xs"><CheckCircle2 className="h-3.5 w-3.5" /> {s.score} pts</span>
                ) : (
                  <span className="flex items-center gap-1 text-yellow-400 text-xs"><Clock className="h-3.5 w-3.5" /> Pendiente</span>
                )}
              </div>
              {s.feedback && <p className="text-xs text-muted bg-surface/50 p-2 rounded-lg mb-2">{s.feedback}</p>}
              {gradingId === s.id ? (
                <div className="flex gap-3 items-end mt-3 flex-wrap">
                  <div><label className="block text-xs text-muted mb-1">Puntaje</label>
                    <input type="number" value={score} onChange={(e) => setScore(e.target.value)} className="w-24 px-3 py-2 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm" /></div>
                  <div className="flex-1"><label className="block text-xs text-muted mb-1">Feedback</label>
                    <input value={feedback} onChange={(e) => setFeedback(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm" /></div>
                  <button onClick={() => handleGrade(s.id)} className="px-4 py-2 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90">Calificar</button>
                  <button onClick={() => setGradingId(null)} className="px-4 py-2 rounded-xl border border-stroke text-muted text-sm hover:text-text-primary">Cancelar</button>
                </div>
              ) : (
                <button onClick={() => setGradingId(s.id)} className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-text-primary mt-1">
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
