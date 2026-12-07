import { createFileRoute, Link } from "@tanstack/react-router";
import ProtectedPage from "@/components/layout/ProtectedPage";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchTask, fetchMySubmission, createSubmission, uploadSubmissionFile } from "@/lib/data";
import type { Task, TaskFile, Submission, SubmissionFile } from "@/lib/types";
import { ArrowLeft, Calendar, Clock, Download, ExternalLink, Upload, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/tarea/$tareaId")({
  component: () => (
    <ProtectedPage roles={["student"]}>
      <TaskDetailPage />
    </ProtectedPage>
  ),
});

function TaskDetailPage() {
  const { tareaId } = Route.useParams();
  const { user, token, profile } = useAuth();
  const [task, setTask] = useState<(Task & { files?: TaskFile[] }) | null>(null);
  const [submission, setSubmission] = useState<(Submission & { files?: SubmissionFile[] }) | null>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (profile?.id || token) load(); }, [profile?.id, token, tareaId]);

  async function load() {
    const t = await fetchTask(token, tareaId) as (Task & { files?: TaskFile[] }) | null;
    setTask(t);
    const s = await fetchMySubmission(token, tareaId, profile?.id) as (Submission & { files?: SubmissionFile[] }) | null;
    setSubmission(s?.id ? s : null);
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!uploadFile || !profile?.id) return;
    if (uploadFile.size > 10 * 1024 * 1024) { setMsg("El archivo no puede superar 10 MB"); return; }
    setUploading(true); setMsg("");
    try {
      const sub = await createSubmission(token, tareaId, profile.id);
      await uploadSubmissionFile(token, sub.id, uploadFile, profile.id, tareaId);
      setMsg("¡Entrega realizada con éxito!");
      setUploadFile(null);
      load();
    } catch (e: unknown) {
      setMsg(e instanceof Error ? e.message : "Error al entregar");
    }
    setUploading(false);
  }

  if (loading) return <div className="p-8 text-muted text-sm">Cargando...</div>;
  if (!task) return <div className="p-8 text-muted">Tarea no encontrada</div>;
  const isOverdue = task.deadline && new Date(task.deadline) < new Date();
  const files = task.files ?? [];

  return (
    <div className="p-6 md:p-8 max-w-4xl">
      <Link to="/tareas" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-text-primary mb-6">
        <ArrowLeft className="h-4 w-4" /> Volver a tareas
      </Link>
      <div className="bg-surface/30 border border-stroke rounded-2xl p-6 mb-6">
        <h1 className="text-3xl font-display italic text-text-primary mb-2">{task.title}</h1>
        <p className="text-sm text-muted whitespace-pre-wrap">{task.description}</p>
        <div className="flex items-center gap-4 mt-4 text-xs text-muted flex-wrap">
          {task.category && <span className="px-2 py-0.5 rounded-full bg-surface border border-stroke">{task.category}</span>}
          {task.deadline && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> Límite: {new Date(task.deadline).toLocaleDateString("es-ES")}</span>}
          {task.max_score != null && <span>Puntaje máximo: {task.max_score}</span>}
          {isOverdue && <span className="text-red-400 flex items-center gap-1"><Clock className="h-3 w-3" /> Vencida</span>}
        </div>
        {files.length > 0 && (
          <div className="mt-6 space-y-2">
            <h3 className="text-xs text-muted uppercase tracking-wider">Archivos adjuntos</h3>
            {files.map((f) => (
              <a key={f.id} href={f.file_url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-2 p-3 rounded-xl bg-surface/50 hover:bg-surface text-sm text-text-primary transition-colors">
                {f.file_type === "link" ? <ExternalLink className="h-4 w-4 text-muted" /> : <Download className="h-4 w-4 text-muted" />}
                {f.file_name}
              </a>
            ))}
          </div>
        )}
      </div>
      {submission ? (
        <div className="bg-surface/30 border border-stroke rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <h2 className="text-lg font-display italic text-text-primary">Tu entrega</h2>
          </div>
          <div className="text-sm text-muted space-y-1">
            <p>Estado: <span className="text-text-primary capitalize">{submission.status}</span></p>
            <p>Entregada: {new Date(submission.submitted_at).toLocaleString("es-ES")}</p>
            {submission.score != null && <p>Calificación: <span className="text-text-primary">{submission.score}</span></p>}
            {submission.feedback && <p>Retroalimentación: <span className="text-text-primary">{submission.feedback}</span></p>}
          </div>
          {(submission.files ?? []).length > 0 && (
            <div className="mt-4 space-y-2">
              {(submission.files ?? []).map((f) => (
                <a key={f.id} href={f.file_url} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-2 p-2 rounded-lg bg-surface/50 hover:bg-surface text-sm text-text-primary transition-colors">
                  <Download className="h-3.5 w-3.5 text-muted" /> {f.file_name}
                </a>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="bg-surface/30 border border-stroke rounded-2xl p-6">
          <h2 className="text-lg font-display italic text-text-primary mb-4">Entregar tarea</h2>
          {msg && (
            <div className={msg.includes("éxito") ? "p-3 rounded-xl text-sm border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 mb-4" : "p-3 rounded-xl text-sm border border-red-500/30 bg-red-500/10 text-red-400 mb-4"}>
              {msg}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Archivo (PDF o imagen, máx. 10 MB)</label>
              <input type="file" accept=".pdf,image/*" onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm text-muted file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:bg-surface file:text-text-primary hover:file:bg-stroke/50" />
            </div>
            <button type="submit" disabled={!uploadFile || uploading}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50">
              <Upload className="h-4 w-4" /> {uploading ? "Subiendo..." : "Entregar"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
