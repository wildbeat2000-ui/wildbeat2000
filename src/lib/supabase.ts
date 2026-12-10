import {createClient, type SupabaseClient} from '@supabase/supabase-js';

function cleanEnvValue(rawValue: string | undefined): string {
  if (!rawValue) return '';
  return rawValue.trim().replace(/^\[+|\]+$/g, '').trim();
}

function normalizeSupabaseUrl(rawUrl: string | undefined): string {
  const cleaned = cleanEnvValue(rawUrl);
  if (!cleaned) return '';
  const stripped = cleaned.replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
  try {
    const parsed = new URL(stripped);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabaseConfigError: string | null = !supabaseUrl
  ? 'VITE_SUPABASE_URL 환경 변수가 비어 있거나 올바른 URL 형식이 아닙니다.'
  : !supabaseAnonKey
    ? 'VITE_SUPABASE_ANON_KEY 환경 변수가 설정되지 않았습니다.'
    : null;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;
