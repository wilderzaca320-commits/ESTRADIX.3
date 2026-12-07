import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import ProtectedPage from "@/components/layout/ProtectedPage";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { fetchResources } from "@/lib/data";
import type { Resource } from "@/lib/types";
import { RESOURCE_CATEGORIES } from "@/lib/types";
import { BookOpen, Download, ExternalLink, Image, Link2, Play, Search } from "lucide-react";

const recursosSearchSchema = z.object({
  category: z.string().optional().catch(undefined),
});

export const Route = createFileRoute("/recursos")({
  validateSearch: (search: Record<string, unknown>) => recursosSearchSchema.parse(search),
  component: () => (
    <ProtectedPage roles={["student"]}>
      <StudentResources />
    </ProtectedPage>
  ),
});

function extractYouTubeId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]{11})/,
    /youtube\.com\/embed\/([\w-]{11})/,
    /youtube\.com\/shorts\/([\w-]{11})/,
  ];
  for (const p of patterns) {
    const m = url.match(p);
    if (m) return m[1];
  }
  return null;
}

function StudentResources() {
  const { token } = useAuth();
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("");

  const routeCategory = Route.useSearch().category;

  useEffect(() => {
    if (routeCategory) setCategory(routeCategory);
  }, [routeCategory]);

  useEffect(() => { load(); }, []);

  async function load() {
    const data = await fetchResources(token) as Resource[];
    setResources(data);
    setLoading(false);
  }

  const filtered = resources.filter((r) => {
    const matchSearch = !search || r.title.toLowerCase().includes(search.toLowerCase()) || r.description?.toLowerCase().includes(search.toLowerCase());
    const matchCat = !category || r.category === category;
    return matchSearch && matchCat;
  });

  function typeIcon(type: string) {
    if (type === "pdf") return <Download className="h-4 w-4" />;
    if (type === "image") return <Image className="h-4 w-4" />;
    if (type === "video") return <Play className="h-4 w-4" />;
    return <Link2 className="h-4 w-4" />;
  }

  if (loading) return <div className="p-8 text-muted text-sm">Cargando recursos...</div>;

  return (
    <div className="p-6 md:p-8 max-w-4xl">
      <h1 className="text-3xl font-display italic text-text-primary mb-2">Recursos</h1>
      <p className="text-sm text-muted mb-6">Materiales educativos organizados por categoría</p>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input type="text" placeholder="Buscar recursos..." value={search} onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60" />
        </div>
        <select value={category} onChange={(e) => setCategory(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-stroke bg-surface/50 text-text-primary text-sm focus:outline-none focus:border-[#4e85bf]/60">
          <option value="">Todas las categorías</option>
          {RESOURCE_CATEGORIES.map((c) => (<option key={c} value={c}>{c}</option>))}
        </select>
      </div>
      {filtered.length === 0 ? (
        <div className="text-center py-16 text-muted">
          <BookOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
          <p>No se encontraron recursos</p>
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((r) => {
            const isVideo = r.resource_type === "video";
            const isEmbeddableProvider = isVideo && /youtube\.com|youtu\.be|vimeo\.com/i.test(r.url || "");
            const videoId = isEmbeddableProvider ? extractYouTubeId(r.url) : null;
            if (isVideo) {
              return (
                <div key={r.id} className="p-4 bg-surface/30 border border-stroke rounded-2xl">
                  <div className="aspect-video overflow-hidden rounded-xl border border-stroke bg-black">
                    {isEmbeddableProvider && videoId ? (
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${videoId}`}
                        title={r.title}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : r.url ? (
                      <video className="w-full h-full" controls preload="metadata" src={r.url}>
                        Tu navegador no soporta la reproducción de video.
                      </video>
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted text-sm">
                        Video pendiente de subida
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-medium text-text-primary">{r.title}</h3>
                      {r.description && <p className="text-xs text-muted mt-0.5">{r.description}</p>}
                    </div>
                    <span className="text-xs text-muted px-2 py-0.5 rounded-full bg-surface border border-stroke whitespace-nowrap shrink-0">{r.category}</span>
                  </div>
                </div>
              );
            }
            return (
              <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-4 p-4 bg-surface/30 hover:bg-surface/60 border border-stroke rounded-2xl transition-colors">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface border border-stroke text-muted shrink-0">{typeIcon(r.resource_type)}</div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-text-primary truncate">{r.title}</h3>
                  <p className="text-xs text-muted truncate">{r.description}</p>
                </div>
                <span className="text-xs text-muted px-2 py-0.5 rounded-full bg-surface border border-stroke whitespace-nowrap">{r.category}</span>
                <ExternalLink className="h-4 w-4 text-muted shrink-0" />
              </a>
            );
          })}
        </div>
      )}
    </div>
  );
}
