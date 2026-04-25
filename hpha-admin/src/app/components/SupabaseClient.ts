// SupabaseClient.ts — real client with realtime + offline-safe wrappers.
// Reads VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY from Cloudflare Pages env.
// If either is missing, falls back to localStorage so dev still works without secrets.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL_ENV = import.meta.env.VITE_SUPABASE_URL;
const KEY_ENV = import.meta.env.VITE_SUPABASE_ANON_KEY;

const ENABLED = Boolean(URL_ENV && KEY_ENV);

export const supabase: SupabaseClient | null = ENABLED
  ? createClient(URL_ENV, KEY_ENV, {
      realtime: { params: { eventsPerSecond: 5 } },
      auth: { persistSession: false },
    })
  : null;

if (!ENABLED && typeof window !== 'undefined') {
  console.warn('[HPHA] Supabase env not set — falling back to localStorage. Set VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY in Cloudflare Pages.');
}

const LS = (key: string) => `hpha-supa-${key}`;

export async function supabaseGet(key: string): Promise<any> {
  if (!supabase) {
    try { return JSON.parse(localStorage.getItem(LS(key)) ?? 'null'); } catch { return null; }
  }
  const { data, error } = await supabase
    .from('app_data')
    .select('value')
    .eq('key', key)
    .maybeSingle();
  if (error) {
    console.error('[supabaseGet]', key, error);
    return null;
  }
  return data?.value ?? null;
}

export async function supabaseSet(key: string, value: any): Promise<boolean> {
  if (!supabase) {
    try { localStorage.setItem(LS(key), JSON.stringify(value)); return true; } catch { return false; }
  }
  const { error } = await supabase
    .from('app_data')
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (error) {
    console.error('[supabaseSet]', key, error);
    return false;
  }
  return true;
}

export function supabaseSubscribe(key: string, cb: (v: any) => void): () => void {
  if (!supabase) return () => {};
  const channel = supabase
    .channel(`app_data_${key}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'app_data', filter: `key=eq.${key}` },
      (payload: any) => {
        const row = payload?.new ?? payload?.old;
        if (row?.value !== undefined) cb(row.value);
      }
    )
    .subscribe();
  return () => { supabase.removeChannel(channel); };
}
