import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedServerClient: SupabaseClient | null = null;

/**
 * Server-only Supabase client authenticated with SUPABASE_SECRET_KEY.
 * Must never be imported from src/ frontend bundles.
 */
export function getServerSupabaseClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error(
      'Missing server Supabase configuration: SUPABASE_URL and SUPABASE_SECRET_KEY are required.'
    );
  }

  if (!cachedServerClient) {
    cachedServerClient = createClient(url, secretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  return cachedServerClient;
}

export function isSupabaseServerConfigured(): boolean {
  return Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      process.env.SUPABASE_SECRET_KEY
  );
}
