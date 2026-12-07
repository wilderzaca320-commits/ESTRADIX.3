import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

function getConfig() {
  return {
    url: import.meta.env.VITE_SUPABASE_URL as string | undefined,
    key: import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
  };
}

export function isConfigured(): boolean {
  const { url, key } = getConfig();
  return (
    !!url &&
    !!key &&
    !url.includes("TU-PROYECTO") &&
    !key.includes("TU-ANON-KEY")
  );
}

export function getSupabase(): SupabaseClient {
  if (_client) return _client;
  const { url, key } = getConfig();
  _client = createClient(url || "", key || "");
  return _client;
}

export const supabase: SupabaseClient = new Proxy({} as SupabaseClient, {
  get(_target, prop, receiver) {
    return Reflect.get(getSupabase(), prop, receiver);
  },
});
