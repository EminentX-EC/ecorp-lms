export function settings(request: Request) {
  const env = process.env;
  const url = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const auth = request.headers.get("authorization");
  return { url, key, auth: auth?.startsWith("Bearer ") ? auth : null };
}
