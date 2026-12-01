// Public project URL and publishable key (the same values the iOS app ships).
// A secret / service_role key must never be used by the website.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(SUPABASE_URL);
export const supabaseConfigured = (SUPABASE_URL.startsWith("https://") || local) && SUPABASE_KEY.startsWith("sb_publishable_");
