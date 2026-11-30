// Used by server rendering, server actions and the proxy only. Read the live
// environment rather than inlining NEXT_PUBLIC_* values from the build machine.
export function getSupabaseConfig() {
  const env = process.env;
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  return url && publishableKey ? { url, publishableKey } : null;
}
