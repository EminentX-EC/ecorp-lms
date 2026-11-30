import { getSupabaseConfig } from "./config";
import "server-only";
import type { Database } from "../database.types";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
export async function createClient() {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Supabase configuration is missing");
  const jar = await cookies();
  return createServerClient<Database>(config.url, config.publishableKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        try {
          values.forEach(({ name, value, options }) =>
            jar.set(name, value, options),
          );
        } catch {
          /* Server Components use the proxy to refresh cookies. */
        }
      },
    },
  });
}
