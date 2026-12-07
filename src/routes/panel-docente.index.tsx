import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchTasks, createTask, updateTask, deleteTask } from "@/lib/data";
import type { Task } from "@/lib/types";
import { TASK_CATEGORIES } from "@/lib/types";
import { Plus, Calendar, Trash2, Edit3 } from "lucide-react";

export const Route = createFileRoute("/panel-docente/")({
  component: TeacherPanel,
});

function TeacherPanel() {
  const { user, token, profile } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [category, setCategory] = useState("");
  const [maxScore, setMaxScore] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (user || token) load(); }, [user, token]);

  async function load() {
    const data = await fetchTasks(token, profile) as Task[];
    setTasks(data);
    setLoading(false);
  }

  function resetForm() {
    setTitle(""); setDescription(""); setDeadline(""); setCategory(""); setMaxScore("");
    setShowForm(false); setEditingId(null);
  }

  function startEdit(task: Task) {
    setEditingId(task.id); setTitle(task.title); setDescription(task.description);
    setDeadline(task.deadline ? task.deadline.slice(0, 16) : "");
    setCategory(task.category ?? ""); setMaxScore(task.max_score?.toString() ?? "");
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile?.id || !title.trim()) return;
    setSaving(true);
    const payload = { title: title.trim(), description: description.trim(), deadline: deadline || null, category: category || null, max_score: maxScore ? Number(maxScore) : null };
    if (editingId) { await updateTask(token, editingId, payload); }
    else { await createTask(token, payload, profile.id); }
    resetForm(); setSaving(false); load();
  }

  async function handleDelete(id: string) {
    if (!confirm("¿Eliminar esta tarea?")) return;
    await deleteTask(token, id);
    load();
  }

  if (loading) return <div className="p-8 text-muted text-sm">Cargando...</div>;

  return (
    <div className="p-6 md:p-8 max-w-4xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display italic text-text-primary">Mis Tareas</h1>
          <p className="text-sm text-muted mt-1">Gestiona las tareas de tus cursos</p>
        </div>
        <button onClick={() => { resetForm(); setShowForm(true); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90">
          <Plus className="h-4 w-4" /> Crear tarea
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-surface/30 border border-stroke rounded-2xl p-6 mb-6 space-y-4">
          <h2 className="text-lg font-display italic text-text-primary">{editingId ? "Editar tarea" : "Nueva tarea"}</h2>
          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1">Título *</label>
            <input required value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60" />
          </div>
          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1">Descripción</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
              className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60 resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-1">Fecha límite</label>
              <input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60" />
            </div>
            <div>
              <label className="block text-xs text-muted uppercase tracking-wider mb-1">Categoría</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm">
                <option value="">Sin categoría</option>
                {TASK_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
              </select>
            </div>
          </div>
          <div className="w-48">
            <label className="block text-xs text-muted uppercase tracking-wider mb-1">Puntaje máximo</label>
            <input type="number" value={maxScore} onChange={(e) => setMaxScore(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60" />
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90 disabled:opacity-50">
              {saving ? "Guardando..." : editingId ? "Actualizar" : "Crear"}
            </button>
            <button type="button" onClick={resetForm}
              className="px-5 py-2.5 rounded-xl border border-stroke text-muted text-sm hover:text-text-primary hover:bg-surface/50">Cancelar</button>
          </div>
        </form>
      )}

      {tasks.length === 0 && !showForm ? (
        <div className="text-center py-16 text-muted"><p>No has creado tareas aún</p></div>
      ) : (
        <div className="space-y-3">
          {tasks.map((t) => (
            <div key={t.id} className="flex items-center gap-4 p-5 bg-surface/30 hover:bg-surface/60 border border-stroke rounded-2xl transition-colors">
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-display italic text-text-primary">{t.title}</h3>
                <p className="text-sm text-muted line-clamp-1 mt-1">{t.description}</p>
                <div className="flex items-center gap-3 mt-2 text-xs text-muted flex-wrap">
                  {t.category && <span className="px-2 py-0.5 rounded-full bg-surface border border-stroke">{t.category}</span>}
                  {t.deadline && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{new Date(t.deadline).toLocaleDateString("es-ES")}</span>}
                  {t.max_score != null && <span>{t.max_score} pts</span>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => startEdit(t)} className="p-2 rounded-lg text-muted hover:text-text-primary hover:bg-surface/50 transition-colors"><Edit3 className="h-4 w-4" /></button>
                <button onClick={() => handleDelete(t.id)} className="p-2 rounded-lg text-muted hover:text-red-400 hover:bg-surface/50 transition-colors"><Trash2 className="h-4 w-4" /></button>
                <Link to="/panel-docente/$id" params={{ id: t.id }} className="text-xs text-muted hover:text-text-primary px-3 py-1.5 rounded-lg hover:bg-surface/50 transition-colors">Ver entregas</Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
