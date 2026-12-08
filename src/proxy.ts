import { getSupabaseConfig } from "@/lib/supabase/config";
import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (
    request.nextUrl.pathname === "/demo" ||
    request.nextUrl.pathname.startsWith("/demo/")
  )
    return response;
  const config = getSupabaseConfig();
  if (!config) return response;
  // Server Actions validate their own session/permissions and can write refreshed
  // cookies directly. The proxy only refreshes cookies, it is not an auth guard;
  // repeating getUser here adds a serial Auth request to every tab read/save.
  if (request.method === "POST" && request.headers.has("next-action")) {
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(values, headers) {
        values.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        values.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers ?? {}).forEach(([key, value]) =>
          response.headers.set(key, value),
        );
      },
    },
  });
  // The session result is deliberately unused. Downstream getUser and the
  // account/RLS checks still authorize every protected read and mutation.
  await supabase.auth.getSession();
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
export const config = {
  matcher: ["/((?!_next/static|_next/image|images/|fonts/|favicon.ico).*)"],
};
