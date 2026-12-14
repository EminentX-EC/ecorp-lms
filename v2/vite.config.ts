import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { resolve } from "node:path";
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, resolve(".."), "NEXT_PUBLIC_SUPABASE_");
  return {
    plugins: [react(), tailwindcss()],
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: "supabase", test: /node_modules\/@supabase\// },
              { name: "navigation", test: /node_modules\/@tanstack\// },
            ],
          },
        },
      },
    },
    server: {
      fs: { allow: [resolve("."), resolve("../src"), resolve("../public")] },
    },
    resolve: { alias: { "@": resolve("../src") }, dedupe: ["zod"] },
    define: {
      __URL__: JSON.stringify(env.NEXT_PUBLIC_SUPABASE_URL || ""),
      __KEY__: JSON.stringify(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ""),
    },
  };
});
