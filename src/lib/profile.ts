import { supabase, isConfigured } from "@/lib/supabase";
import { api, apiUpload, isBackendAvailable } from "@/lib/api";
import type { Profile } from "@/lib/types";

function useBackend(token: string | null): boolean {
  return !!token && isBackendAvailable();
}

async function getSupabaseUserId(): Promise<string | null> {
  if (!isConfigured()) return null;
  const { data: { user } } = await supabase.auth.getUser();
  return user?.id ?? null;
}

export async function updateProfile(
  token: string | null,
  data: Partial<Profile>,
): Promise<Profile> {
  if (useBackend(token)) {
    return await api<Profile>("/api/users/me", {
      method: "PUT",
      body: data,
      token: token!,
    });
  }
  if (isConfigured()) {
    const userId = data.id ?? (await getSupabaseUserId());
    if (!userId) throw new Error("No se pudo identificar el usuario");
    const fields: Record<string, unknown> = { ...data };
    delete fields.id;
    delete fields.role;
    delete fields.created_at;
    fields.id = userId;
    const { error } = await supabase
      .from("profiles")
      .upsert(fields, { onConflict: "id" });
    if (error) {
      console.error("[updateProfile supabase error]", error);
      if (error.message.includes("column") && error.message.includes("does not exist")) {
        throw new Error(
          "Faltan columnas en la tabla profiles. Ejecuta la migración SQL en Supabase."
        );
      }
      throw new Error(error.message);
    }
    const { data: updated } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    return updated as Profile;
  }
  throw new Error("Servicio no disponible");
}

export async function uploadAvatar(
  token: string | null,
  file: File,
): Promise<{ avatar_url: string }> {
  if (useBackend(token)) {
    return await apiUpload<{ avatar_url: string }>(
      "/api/users/me/avatar",
      file,
      token!,
    );
  }
  if (isConfigured()) {
    const userId = await getSupabaseUserId();
    if (!userId) throw new Error("No autenticado");
    const ext = file.name.split(".").pop() || "jpg";
    const path = `${userId}.${ext}`;
    const { error: uploadErr } = await supabase.storage
      .from("avatars")
      .upload(path, file, { upsert: true });
    if (uploadErr) {
      console.error("[avatar storage error]", uploadErr);
      if (uploadErr.message.includes("Bucket not found")) {
        throw new Error("El bucket 'avatars' no existe. Ejecuta la migración SQL en Supabase.");
      }
      throw new Error(uploadErr.message);
    }
    const { data: urlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(path);
    const avatarUrl = urlData.publicUrl;
    const { error: updateErr } = await supabase
      .from("profiles")
      .upsert({ id: userId, avatar_url: avatarUrl }, { onConflict: "id" });
    if (updateErr) {
      console.error("[avatar profile update error]", updateErr);
      throw new Error(updateErr.message);
    }
    return { avatar_url: avatarUrl };
  }
  throw new Error("Servicio no disponible");
}
