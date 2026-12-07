const API_BASE = import.meta.env.VITE_API_URL || "";

interface ApiOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export function isBackendAvailable(): boolean {
  return !!API_BASE;
}

export async function api<T = unknown>(path: string, opts: ApiOptions = {}): Promise<T> {
  if (!API_BASE) throw new ApiError(0, "Backend no configurado");
  const { method = "GET", body, token } = opts;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({ detail: res.statusText }));
    throw new ApiError(res.status, data.detail ?? res.statusText);
  }
  return res.json();
}

export async function apiUpload<T = unknown>(path: string, file: File, token: string): Promise<T> {
  if (!API_BASE) throw new ApiError(0, "Backend no configurado");
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({ detail: res.statusText }));
    throw new ApiError(res.status, data.detail ?? res.statusText);
  }
  return res.json();
}
