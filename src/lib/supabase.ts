/**
 * Browser-safe Supabase client for Dev Handbook.
 *
 * Uses ONLY PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY.
 * Never imports or exposes SUPABASE_SECRET_KEY. All access control is enforced
 * by PostgreSQL Row Level Security (RLS) policies in Supabase.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

const SUPABASE_URL = (import.meta.env.PUBLIC_SUPABASE_URL ?? '').trim();
const SUPABASE_PUBLISHABLE_KEY = (import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

let browserClient: SupabaseClient<Database> | null = null;

export function getSupabaseConfigIssue(): string | null {
  if (!SUPABASE_URL) {
    return 'PUBLIC_SUPABASE_URL is not configured.';
  }
  if (!/^https?:\/\/.+/.test(SUPABASE_URL)) {
    return 'PUBLIC_SUPABASE_URL must be a valid http(s) URL.';
  }
  if (!SUPABASE_PUBLISHABLE_KEY) {
    return 'PUBLIC_SUPABASE_PUBLISHABLE_KEY is not configured.';
  }
  if (/^https?:\/\//i.test(SUPABASE_PUBLISHABLE_KEY) || SUPABASE_PUBLISHABLE_KEY.length < 20) {
    return 'PUBLIC_SUPABASE_PUBLISHABLE_KEY looks misconfigured (expected an sb_publishable_... or anon JWT key, not a URL).';
  }
  return null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfigIssue() === null;
}

export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (typeof window === 'undefined') return null;
  if (!isSupabaseConfigured()) return null;

  if (!browserClient) {
    browserClient = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        storageKey: 'dev-handbook:supabase-auth:v1',
      },
    });
  }
  return browserClient;
}
