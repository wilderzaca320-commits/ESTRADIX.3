import { supabase, isConfigured } from "@/lib/supabase";
import { api, apiUpload, isBackendAvailable } from "@/lib/api";
import type { MyStudent, MyStudentSubmission } from "@/lib/types";

function useBackend(token: string | null): boolean {
  return !!token && isBackendAvailable();
}

function filterTasksForRole(tasks: unknown[], profile?: { id?: string; role?: string | null } | null): unknown[] {
  if (profile?.role !== "teacher" || !profile.id) return tasks;
  return (tasks as Record<string, unknown>[]).filter((t) => t.created_by === profile.id);
}

export async function fetchTasks(token: string | null, profile?: { id?: string; role?: string | null } | null) {
  if (useBackend(token)) {
    try { return filterTasksForRole(await api<unknown[]>("/api/tasks/", { token: token! }), profile); } catch {}
  }
  if (isConfigured()) {
    let q = supabase.from("tasks").select("*").order("created_at", { ascending: false });
    if (profile?.role === "teacher" && profile.id) q = q.eq("created_by", profile.id);
    const { data } = await q;
    return (data as unknown[]) ?? [];
  }
  return [];
}

export async function fetchTask(token: string | null, taskId: string) {
  if (useBackend(token)) {
    try { return await api<unknown>(`/api/tasks/${taskId}`, { token: token! }); } catch {}
  }
  if (isConfigured()) {
    const { data: t } = await supabase.from("tasks").select("*").eq("id", taskId).single();
    if (!t) return null;
    const { data: f } = await supabase.from("task_files").select("*").eq("task_id", taskId);
    return { ...t, files: f ?? [] };
  }
  return null;
}

export async function fetchMySubmission(token: string | null, taskId: string, userId: string | undefined) {
  if (useBackend(token)) {
    try {
      const sub = await api<unknown>(`/api/submissions/my/${taskId}`, { token: token! });
      return sub;
    } catch {}
  }
  if (isConfigured() && userId) {
    const { data: s } = await supabase.from("submissions").select("*").eq("task_id", taskId).eq("student_id", userId).single();
    if (!s) return null;
    const { data: sf } = await supabase.from("submission_files").select("*").eq("submission_id", s.id);
    return { ...s, files: sf ?? [] };
  }
  return null;
}

export async function createSubmission(token: string | null, taskId: string, userId: string) {
  if (useBackend(token)) {
    return await api<{ id: string }>(`/api/submissions/${taskId}`, { method: "POST", token: token! });
  }
  if (isConfigured()) {
    const { data, error } = await supabase.from("submissions").insert({ task_id: taskId, student_id: userId, status: "submitted" }).select().single();
    if (error) throw error;
    return data as { id: string };
  }
  throw new Error("Servicio no disponible");
}

export async function uploadSubmissionFile(token: string | null, submissionId: string, file: File, userId: string, taskId: string) {
  if (useBackend(token)) {
    return await apiUpload(`/api/submissions/${submissionId}/files`, file, token!);
  }
  if (isConfigured()) {
    const filePath = `${userId}/${taskId}/${Date.now()}_${file.name}`;
    const { error } = await supabase.storage.from("submissions").upload(filePath, file);
    if (error) throw error;
    const { data: urlData } = supabase.storage.from("submissions").getPublicUrl(filePath);
    const fileType = file.type === "application/pdf" ? "pdf" : "image";
    await supabase.from("submission_files").insert({ submission_id: submissionId, file_name: file.name, file_url: urlData.publicUrl, file_type: fileType });
    return {};
  }
  throw new Error("Servicio no disponible");
}

export async function fetchSubmissionsForTask(token: string | null, taskId: string) {
  if (useBackend(token)) {
    try { return await api<unknown[]>(`/api/submissions/task/${taskId}`, { token: token! }); } catch {}
  }
  if (isConfigured()) {
    const { data } = await supabase.from("submissions").select("*, student:profiles!submissions_student_id_fkey(full_name)").eq("task_id", taskId).order("submitted_at", { ascending: false });
    return (data as unknown[]) ?? [];
  }
  return [];
}

export async function fetchAllSubmissions(token: string | null, userId: string | undefined) {
  if (useBackend(token)) {
    try { return await api<unknown[]>("/api/submissions/all", { token: token! }); } catch {}
  }
  if (isConfigured() && userId) {
    const { data: myTasks } = await supabase.from("tasks").select("id").eq("created_by", userId);
    const taskIds = myTasks?.map((t: { id: string }) => t.id) ?? [];
    if (taskIds.length === 0) return [];
    const { data } = await supabase.from("submissions").select("*, student:profiles!submissions_student_id_fkey(full_name), task:tasks(title)").in("task_id", taskIds).order("submitted_at", { ascending: false });
    return (data as unknown[]) ?? [];
  }
  return [];
}

function toMyStudentSub(row: Record<string, unknown>): MyStudentSubmission {
  return {
    id: String(row.id ?? ""),
    task_id: String(row.task_id ?? ""),
    task_title: (row.task as { title?: string } | null)?.title ?? null,
    status: String(row.status ?? "pending"),
    score: typeof row.score === "number" ? row.score : null,
    feedback: row.feedback ? String(row.feedback) : null,
    submitted_at: String(row.submitted_at ?? ""),
  };
}

export async function fetchMyStudents(token: string | null, teacherId: string | undefined): Promise<MyStudent[]> {
  const rows = (await fetchAllSubmissions(token, teacherId)) as Record<string, unknown>[];
  const byStudent = new Map<string, MyStudent>();

  for (const row of rows) {
    const sid = String(row.student_id ?? "");
    if (!sid) continue;
    const sub = toMyStudentSub(row);
    if (!byStudent.has(sid)) {
      const srow = row as Record<string, unknown>;
      const fullName =
        (srow.student as { full_name?: string } | null)?.full_name ??
        (srow.student as Record<string, unknown> | null)?.full_name ??
        "Estudiante";
      byStudent.set(sid, {
        id: sid,
        full_name: String(fullName),
        total_submissions: 0,
        graded_count: 0,
        pending_count: 0,
        average_score: null,
        last_submission_at: null,
        submissions: [],
      });
    }
    const entry = byStudent.get(sid)!;
    entry.submissions.push(sub);
    entry.total_submissions += 1;
    if (sub.status === "graded") entry.graded_count += 1;
    else entry.pending_count += 1;
    if (!entry.last_submission_at || sub.submitted_at > entry.last_submission_at) entry.last_submission_at = sub.submitted_at;
  }

  const result = Array.from(byStudent.values());
  for (const s of result) {
    const scored = s.submissions.filter((x) => x.status === "graded" && typeof x.score === "number");
    s.average_score = scored.length ? scored.reduce((a, x) => a + (x.score ?? 0), 0) / scored.length : null;
    s.submissions.sort((a, b) => (a.submitted_at < b.submitted_at ? 1 : -1));
  }
  result.sort((a, b) => (a.full_name < b.full_name ? -1 : a.full_name > b.full_name ? 1 : 0));
  return result;
}

export async function gradeSubmission(token: string | null, submissionId: string, score: number, feedback: string) {
  if (useBackend(token)) {
    return await api(`/api/submissions/${submissionId}/grade`, { method: "PUT", body: { score, feedback }, token: token! });
  }
  if (isConfigured()) {
    const { error } = await supabase.from("submissions").update({ score, feedback: feedback || null, status: "graded", graded_at: new Date().toISOString() }).eq("id", submissionId);
    if (error) throw error;
    return {};
  }
  throw new Error("Servicio no disponible");
}

export async function createTask(token: string | null, payload: Record<string, unknown>, userId: string) {
  if (useBackend(token)) {
    return await api("/api/tasks/", { method: "POST", body: payload, token: token! });
  }
  if (isConfigured()) {
    const { error } = await supabase.from("tasks").insert({ ...payload, created_by: userId });
    if (error) throw error;
    return {};
  }
  throw new Error("Servicio no disponible");
}

export async function updateTask(token: string | null, taskId: string, payload: Record<string, unknown>) {
  if (useBackend(token)) {
    return await api(`/api/tasks/${taskId}`, { method: "PUT", body: payload, token: token! });
  }
  if (isConfigured()) {
    const { error } = await supabase.from("tasks").update(payload).eq("id", taskId);
    if (error) throw error;
    return {};
  }
  throw new Error("Servicio no disponible");
}

export async function deleteTask(token: string | null, taskId: string) {
  if (useBackend(token)) {
    return await api(`/api/tasks/${taskId}`, { method: "DELETE", token: token! });
  }
  if (isConfigured()) {
    const { error } = await supabase.from("tasks").delete().eq("id", taskId);
    if (error) throw error;
    return {};
  }
  throw new Error("Servicio no disponible");
}

export async function fetchResources(token: string | null) {
  if (useBackend(token)) {
    try { return await api<unknown[]>("/api/resources/", { token: token! }); } catch {}
  }
  if (isConfigured()) {
    const { data } = await supabase.from("resources").select("*").order("created_at", { ascending: false });
    return (data as unknown[]) ?? [];
  }
  return [];
}

export async function createResource(token: string | null, payload: Record<string, unknown>, userId?: string) {
  if (useBackend(token)) {
    return await api("/api/resources/", { method: "POST", body: payload, token: token! });
  }
  if (isConfigured()) {
    const { data, error } = await supabase.from("resources").insert({ ...payload, created_by: userId }).select().single();
    if (error) throw error;
    return data as Record<string, unknown>;
  }
  throw new Error("Servicio no disponible");
}

export async function updateResource(token: string | null, resourceId: string, payload: Record<string, unknown>) {
  if (useBackend(token)) {
    return await api(`/api/resources/${resourceId}`, { method: "PUT", body: payload, token: token! });
  }
  if (isConfigured()) {
    const clean = Object.fromEntries(Object.entries(payload).filter(([, v]) => v !== undefined && v !== null));
    const { error } = await supabase.from("resources").update(clean).eq("id", resourceId);
    if (error) throw error;
    return {};
  }
  throw new Error("Servicio no disponible");
}

export async function deleteResource(token: string | null, resourceId: string) {
  if (useBackend(token)) {
    return await api(`/api/resources/${resourceId}`, { method: "DELETE", token: token! });
  }
  if (isConfigured()) {
    const { error } = await supabase.from("resources").delete().eq("id", resourceId);
    if (error) throw error;
    return {};
  }
  throw new Error("Servicio no disponible");
}

export async function uploadResourceVideo(
  token: string | null,
  resourceId: string,
  file: File,
  onProgress?: (percent: number) => void,
) {
  if (useBackend(token)) {
    onProgress?.(0);
    const result = await apiUpload(`/api/resources/${resourceId}/upload-video`, file, token!);
    onProgress?.(100);
    return result;
  }
  throw new Error("Subir video requiere el backend Python (uvicorn backend.main:app)");
}

export async function fetchUsers(token: string | null, role?: string, search?: string) {
  if (useBackend(token)) {
    const params = new URLSearchParams();
    if (role) params.set("role", role);
    if (search) params.set("search", search);
    const qs = params.toString();
    try { return await api<unknown[]>(`/api/users/${qs ? `?${qs}` : ""}`, { token: token! }); } catch {}
  }
  if (isConfigured()) {
    let q = supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (role) q = q.eq("role", role);
    const { data } = await q;
    let users = (data as Record<string, unknown>[]) ?? [];
    if (search) {
      const s = search.toLowerCase();
      users = users.filter((u) => ((u.full_name as string) || "").toLowerCase().includes(s));
    }
    return users;
  }
  return [];
}

export async function fetchUserStats(token: string | null) {
  if (useBackend(token)) {
    try { return await api<{ student: number; teacher: number; admin: number }>("/api/users/stats", { token: token! }); } catch {}
  }
  if (isConfigured()) {
    const counts: Record<string, number> = {};
    for (const r of ["student", "teacher", "admin"]) {
      const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", r);
      counts[r] = count ?? 0;
    }
    return counts as { student: number; teacher: number; admin: number };
  }
  return { student: 0, teacher: 0, admin: 0 };
}

export async function toggleUserRole(token: string | null, userId: string, currentRole: string) {
  const newRole = currentRole === "student" ? "teacher" : "student";
  if (useBackend(token)) {
    return await api(`/api/users/${userId}/role`, { method: "PUT", token: token! });
  }
  if (isConfigured()) {
    const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", userId);
    if (error) throw error;
    return {};
  }
  throw new Error("Servicio no disponible");
}

export async function createTeacher(token: string | null, email: string, password: string, fullName: string) {
  if (useBackend(token)) {
    return await api("/api/auth/create-teacher", { method: "POST", body: { email, password, full_name: fullName }, token: token! });
  }
  throw new Error("Crear docente requiere el backend Python (uvicorn backend.main:app)");
}
