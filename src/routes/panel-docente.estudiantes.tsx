import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchMyStudents, gradeSubmission } from "@/lib/data";
import type { MyStudent, MyStudentSubmission } from "@/lib/types";
import { CheckCircle2, ChevronDown, ChevronRight, Clock, GraduationCap, Star, Users } from "lucide-react";

export const Route = createFileRoute("/panel-docente/estudiantes")({
  component: MyStudents,
});

function gradeCounts(s: MyStudent) {
  return `${s.graded_count} calificadas · ${s.pending_count} pendientes`;
}

function MyStudents() {
  const { token, profile } = useAuth();
  const [students, setStudents] = useState<MyStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [gradingId, setGradingId] = useState<string | null>(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    if (!profile?.id) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.id, token]);

  async function load() {
    const data = await fetchMyStudents(token, profile?.id);
    setStudents(data);
    setLoading(false);
  }

  async function handleGrade(subId: string) {
    if (!score) return;
    await gradeSubmission(token, subId, Number(score), feedback.trim());
    setGradingId(null);
    setScore("");
    setFeedback("");
    await load();
  }

  if (loading) return <div className="p-8 text-muted text-sm">Cargando...</div>;

  return (
    <div className="p-6 md:p-8 max-w-5xl">
      <div className="flex items-center gap-3 mb-2">
        <GraduationCap className="h-7 w-7 text-text-primary" />
        <h1 className="text-3xl font-display italic text-text-primary">Mis Estudiantes</h1>
      </div>
      <p className="text-sm text-muted mb-8">
        {students.length === 0
          ? "Estudiantes que han entregado tareas tuyas."
          : `${students.length} estudiante(s) con entregas en tus tareas`}
      </p>

      {students.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Users className="h-12 w-12 text-muted/40 mb-4" />
          <p className="text-muted">Aún no tienes entregas de estudiantes</p>
          <p className="text-xs text-muted/70 mt-1">
            Cuando un estudiante entregue una de tus tareas, aparecerá aquí con su resumen.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {students.map((s) => {
            const open = expandedId === s.id;
            return (
              <div key={s.id} className="bg-surface/30 border border-stroke rounded-2xl overflow-hidden">
                <button
                  onClick={() => setExpandedId(open ? null : s.id)}
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-surface/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    {open ? (
                      <ChevronDown className="h-4 w-4 text-muted" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted" />
                    )}
                    <div>
                      <h3 className="text-sm font-medium text-text-primary">{s.full_name}</h3>
                      <p className="text-xs text-muted">{gradeCounts(s)} · {s.total_submissions} entregas</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-sm font-display italic text-text-primary">
                      {s.average_score !== null ? `${s.average_score.toFixed(2)} pts` : "Sin calificar"}
                    </span>
                    {s.last_submission_at && (
                      <span className="text-[10px] text-muted">
                        Última entrega: {new Date(s.last_submission_at).toLocaleString("es-ES")}
                      </span>
                    )}
                  </div>
                </button>

                {open && (
                  <div className="border-t border-stroke/50 p-5 space-y-3">
                    {s.submissions.length === 0 ? (
                      <p className="text-xs text-muted">Sin entregas registradas.</p>
                    ) : (
                      s.submissions.map((sub) => (
                        <SubmissionRow
                          key={sub.id}
                          sub={sub}
                          grading={gradingId === sub.id}
                          score={score}
                          feedback={feedback}
                          setScore={setScore}
                          setFeedback={setFeedback}
                          onGrade={() => handleGrade(sub.id)}
                          onStart={() => { setGradingId(sub.id); setScore(""); setFeedback(""); }}
                          onCancel={() => setGradingId(null)}
                        />
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SubmissionRow({
  sub,
  grading,
  score,
  feedback,
  setScore,
  setFeedback,
  onGrade,
  onStart,
  onCancel,
}: {
  sub: MyStudentSubmission;
  grading: boolean;
  score: string;
  feedback: string;
  setScore: (v: string) => void;
  setFeedback: (v: string) => void;
  onGrade: () => void;
  onStart: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="bg-surface/30 border border-stroke rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <div>
          <h4 className="text-sm font-medium text-text-primary">{sub.task_title ?? "Tarea"}</h4>
          <p className="text-xs text-muted">{new Date(sub.submitted_at).toLocaleString("es-ES")}</p>
        </div>
        {sub.status === "graded" ? (
          <span className="flex items-center gap-1 text-emerald-400 text-xs">
            <CheckCircle2 className="h-3.5 w-3.5" /> {sub.score ?? "-"} pts
          </span>
        ) : (
          <span className="flex items-center gap-1 text-yellow-400 text-xs">
            <Clock className="h-3.5 w-3.5" /> Pendiente
          </span>
        )}
      </div>
      {sub.feedback && <p className="text-xs text-muted bg-surface/50 p-2 rounded-lg mb-2">Retroalimentación: {sub.feedback}</p>}
      {grading ? (
        <div className="flex gap-3 items-end mt-3 flex-wrap">
          <div>
            <label className="block text-xs text-muted mb-1">Puntaje</label>
            <input
              type="number"
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="w-24 px-3 py-2 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm"
            />
          </div>
          <div className="flex-1">
            <label className="block text-xs text-muted mb-1">Feedback</label>
            <input
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm"
            />
          </div>
          <button onClick={onGrade} className="px-4 py-2 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90">
            Calificar
          </button>
          <button onClick={onCancel} className="px-4 py-2 rounded-xl border border-stroke text-muted text-sm hover:text-text-primary">
            Cancelar
          </button>
        </div>
      ) : (
        <button onClick={onStart} className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-text-primary mt-1">
          <Star className="h-3.5 w-3.5" /> Calificar
        </button>
      )}
    </div>
  );
}
