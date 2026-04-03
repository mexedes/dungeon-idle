/**
 * SupabaseService — lazy singleton client.
 *
 * Reads VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from the Vite env.
 * If either is missing the client is null and all callers must handle the
 * offline/degraded path gracefully — the game must work without Supabase.
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';

let _client: SupabaseClient | null = null;
let _initialised = false;

function init(): SupabaseClient | null {
  if (_initialised) return _client;
  _initialised = true;

  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  if (!url || !key) {
    console.warn('[SupabaseService] Missing env vars — cloud features disabled.');
    return null;
  }

  _client = createClient(url, key, {
    auth: { persistSession: false },
  });
  return _client;
}

export const SupabaseService = {
  get client(): SupabaseClient | null {
    return init();
  },
} as const;
