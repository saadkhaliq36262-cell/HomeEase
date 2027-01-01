import { createClient } from "@supabase/supabase-js";

function assertServer() {
  if (typeof window !== "undefined") {
    throw new Error("Supabase server client must only be used on the server.");
  }
}

export function isSupabaseConfigured() {
  assertServer();
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return Boolean(
    url &&
      key &&
      !url.includes("your-project.supabase.co") &&
      !key.includes("your_supabase_service_role_key")
  );
}

let cachedClient = null;

export function getSupabase() {
  assertServer();
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL.trim(),
      process.env.SUPABASE_SERVICE_ROLE_KEY.trim(),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );
  }
  return cachedClient;
}
