import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchResources, createResource, updateResource, deleteResource, uploadResourceVideo } from "@/lib/data";
import type { Resource } from "@/lib/types";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Video, Save, X, Link2, Upload, FileVideo } from "lucide-react";

const MAX_VIDEO_MB = 100;
const VALID_LINK = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be|vimeo\.com)/i;

export const Route = createFileRoute("/panel-docente/videos")({
  component: TeacherVideos,
});

type Mode = "upload" | "link";

function emptyForm() {
  return { title: "", description: "", url: "", category: "Videos" };
}

function TeacherVideos() {
  const { token, profile } = useAuth();
  const [videos, setVideos] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm());
  const [mode, setMode] = useState<Mode>("link");
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { load(); }, []);

  async function load() {
    const data = await fetchResources(token) as Resource[];
    setVideos(data.filter((r) => r.resource_type === "video"));
    setLoading(false);
  }

  function resetForm() {
    setForm(emptyForm());
    setFile(null);
    setProgress(null);
    setEditingId(null);
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (mode === "link" && !form.url.trim()) {
      setError("La URL del video es obligatoria");
      return;
    }
    if (mode === "link" && !VALID_LINK.test(form.url.trim())) {
      setError("La URL debe ser de YouTube o Vimeo");
      return;
    }
    if (mode === "upload" && !file) {
      setError("Selecciona un archivo de video");
      return;
    }
    if (mode === "upload" && file && file.size > MAX_VIDEO_MB * 1024 * 1024) {
      setError(`El video excede ${MAX_VIDEO_MB} MB`);
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const payload: Record<string, unknown> = {
          title: form.title,
          description: form.description,
          category: form.category,
          resource_type: "video",
        };
        if (mode === "link") payload.url = form.url.trim();
        if (mode === "upload" && file) {
          // re-subir el archivo en el recurso existente
          await uploadResourceVideo(token, editingId, file, setProgress);
          payload.url = undefined;
        }
        await updateResource(token, editingId, payload);
        toast.success("Video actualizado");
        resetForm();
        load();
      } else {
        if (mode === "link") {
          await createResource(token, { ...form, url: form.url.trim(), resource_type: "video" }, profile?.id);
          toast.success("Video publicado");
          resetForm();
          load();
        } else if (file) {
          // 1. crear recurso sin URL (pendiente de subida)
          const created = await createResource(token, {
            title: form.title,
            description: form.description,
            category: form.category,
            resource_type: "video",
          }, profile?.id) as { id: string };
          const resourceId = (created as { id?: string }).id;
          if (!resourceId) throw new Error("No se pudo crear el recurso");
          try {
            // 2. subir el archivo
            await uploadResourceVideo(token, resourceId, file, setProgress);
            toast.success("Video publicado");
            resetForm();
            load();
          } catch (uploadErr) {
            // 3. si falla la subida, borrar el recurso creado para no dejar basura
            try { await deleteResource(token, resourceId); } catch {}
            throw uploadErr;
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al guardar el video";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
      setProgress(null);
    }
  }

  function startEdit(r: Resource) {
    setEditingId(r.id);
    setForm({ title: r.title, description: r.description ?? "", url: r.url, category: r.category });
    setMode(r.url && !/youtube\.com|youtu\.be|vimeo\.com/i.test(r.url) ? "upload" : "link");
    setFile(null);
    setProgress(null);
    setError("");
  }

  async function handleDelete(id: string) {
    await deleteResource(token, id);
    toast.success("Video eliminado");
    load();
  }

  if (loading) return <div className="p-8 text-muted text-sm">Cargando...</div>;

  return (
    <div className="p-6 md:p-8 max-w-3xl">
      <h1 className="text-3xl font-display italic text-text-primary mb-2">Videos de Estadística</h1>
      <p className="text-sm text-muted mb-8">Publica videoclases de YouTube/Vimeo o sube tus propios videos</p>

      <form onSubmit={handleSubmit} className="bg-surface/30 border border-stroke rounded-2xl p-5 mb-8 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <h2 className="text-lg font-display italic text-text-primary">
            {editingId ? "Editar video" : "Nuevo video"}
          </h2>
          <div className="inline-flex rounded-xl border border-stroke p-1 bg-surface/50">
            <button
              type="button"
              onClick={() => setMode("link")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm transition-colors ${
                mode === "link" ? "bg-text-primary text-bg" : "text-muted hover:text-text-primary"
              }`}
            >
              <Link2 className="h-4 w-4" /> Enviar link
            </button>
            <button
              type="button"
              onClick={() => setMode("upload")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm transition-colors ${
                mode === "upload" ? "bg-text-primary text-bg" : "text-muted hover:text-text-primary"
              }`}
            >
              <Upload className="h-4 w-4" /> Subir video
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-400 text-sm">{error}</div>
        )}

        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Título</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60"
            placeholder="Ej. Distribución Normal"
          />
        </div>
        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Descripción (opcional)</label>
          <input
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60"
            placeholder="Breve descripción del video"
          />
        </div>

        {mode === "link" ? (
          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">URL del video</label>
            <input
              type="url"
              required
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60"
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
        ) : (
          <div>
            <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Archivo de video</label>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-stroke rounded-xl p-6 flex flex-col items-center gap-2 text-center hover:border-[#4e85bf]/60 transition-colors bg-surface/30"
            >
              <FileVideo className="h-8 w-8 text-muted" />
              {file ? (
                <div>
                  <p className="text-sm text-text-primary">{file.name}</p>
                  <p className="text-xs text-muted">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-text-primary">Arrastra tu video aquí o haz clic para seleccionar</p>
                  <p className="text-xs text-muted mt-1">MP4, WebM, etc. · máx. {MAX_VIDEO_MB} MB</p>
                </div>
              )}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
          </div>
        )}

        {mode === "upload" && progress !== null && (
          <div>
            <div className="h-2 rounded-full bg-surface border border-stroke overflow-hidden">
              <div className="h-full accent-gradient transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="text-xs text-muted mt-1">{progress}%</p>
          </div>
        )}

        <div>
          <label className="block text-xs text-muted uppercase tracking-wider mb-1.5">Categoría</label>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60"
          >
            <option value="Videos">Videos</option>
            <option value="Ejercicios Resueltos">Ejercicios Resueltos</option>
            <option value="Formularios">Formularios</option>
            <option value="Documentos">Documentos</option>
          </select>
        </div>
        <div className="flex gap-3 pt-1">
          <button
            type="submit"
            disabled={saving || (mode === "upload" && !file)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-text-primary text-bg text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {editingId ? <><Save className="h-4 w-4" /> Guardar cambios</> : <><Plus className="h-4 w-4" /> Publicar video</>}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stroke text-muted text-sm hover:text-text-primary"
            >
              <X className="h-4 w-4" /> Cancelar
            </button>
          )}
        </div>
      </form>

      <h2 className="text-sm text-muted uppercase tracking-wider mb-3">Videos publicados ({videos.length})</h2>
      {videos.length === 0 ? (
        <div className="text-center py-12 text-muted">
          <Video className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p>Aún no has publicado videos</p>
        </div>
      ) : (
        <div className="space-y-3">
          {videos.map((v) => (
            <div key={v.id} className="flex items-center gap-4 p-4 bg-surface/30 border border-stroke rounded-2xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface border border-stroke text-muted shrink-0">
                <Video className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-medium text-text-primary truncate">{v.title}</h3>
                <p className="text-xs text-muted truncate">
                  {v.url || "Sin URL (pendiente de subida)"}
                </p>
              </div>
              <span className="text-xs text-muted px-2 py-0.5 rounded-full bg-surface border border-stroke whitespace-nowrap">{v.category}</span>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => startEdit(v)} className="p-2 rounded-lg text-muted hover:text-text-primary hover:bg-surface/60" aria-label="Editar">
                  <Pencil className="h-4 w-4" />
                </button>
                <button onClick={() => handleDelete(v.id)} className="p-2 rounded-lg text-muted hover:text-red-400 hover:bg-surface/60" aria-label="Eliminar">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
