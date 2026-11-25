import { createDemoApi, createHttpApi, createLocalStore, createServerApi, type ServerApi, type StudyPriorApi } from './api';
import { createSupabaseAdapters } from './supabase-rest';

export * from './api';
export const local = createLocalStore();
const demo = createDemoApi(local, {
  simulateFailure: () => import.meta.env.DEV && new URLSearchParams(window.location.search).has('demoFail'),
});
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim();
const base = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
const supabase = supabaseUrl && supabaseKey ? createSupabaseAdapters(supabaseUrl, supabaseKey) : null;
export const api: StudyPriorApi = supabase?.api ?? (base ? createHttpApi(base, (u, i) => fetch(u, i), demo) : demo);
export const server: ServerApi | null = supabase?.server ?? (base ? createServerApi(base, (u, i) => fetch(u, i)) : null);
export const backendMode = supabase ? 'supabase' : base ? 'legacy-api' : 'demo';
export const supabasePasswordRecovery = supabase?.isRecoverySession() ?? false;
