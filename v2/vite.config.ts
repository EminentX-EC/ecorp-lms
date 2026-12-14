import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfig from "./tsconfig.json" with { type: "json" };
import pkg from "./package.json" with { type: "json" };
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
    resolve: {
      alias: [
        ...Object.entries(tsconfig.compilerOptions.paths)
          .filter(([k]) => !k.includes("*") && k !== "zod")
          .map(([find, [target]]) => ({ find, replacement: resolve(target) })),
        { find: "@", replacement: resolve("../src") },
      ],
      dedupe: Object.keys(pkg.dependencies),
    },
    define: {
      __URL__: JSON.stringify(env.NEXT_PUBLIC_SUPABASE_URL || ""),
      __KEY__: JSON.stringify(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ""),
    },
  };
});
