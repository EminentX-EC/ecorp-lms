import { build } from "esbuild";
import postcss from "postcss";
import tailwind from "@tailwindcss/postcss";
import { mkdir, readFile, writeFile, copyFile, cp } from "node:fs/promises";
import path from "node:path";
const root = process.cwd();
const out = path.resolve(process.argv[2] ?? "demo-dist");
await mkdir(path.join(out, "images"), { recursive: true });
await build({
  stdin: {
    contents: `import React from 'react'; import {createRoot} from 'react-dom/client'; import {DemoApp} from './src/features/demo/demo-app'; createRoot(document.getElementById('root')).render(React.createElement(DemoApp));`,
    resolveDir: root,
    loader: "tsx",
  },
  bundle: true,
  external: ["/images/*", "/fonts/*"],
  minify: true,
  outfile: path.join(out, "app.js"),
  define: { "process.env.NODE_ENV": '"production"' },
  jsx: "automatic",
  tsconfig: path.join(root, "tsconfig.json"),
});
const result = await postcss([
  tailwind({ base: root, optimize: true }),
]).process(await readFile(path.join(root, "src/app/globals.css"), "utf8"), {
  from: path.join(root, "src/app/globals.css"),
  to: path.join(out, "app.css"),
});
const moduleCss = await readFile(path.join(out, "app.css"), "utf8");
await writeFile(path.join(out, "app.css"), result.css + "\n" + moduleCss);
for (const image of [
  "ec-banner-bg.webp",
  "ecorp-logo.png",
  "student-avatar.webp",
  "course-mountains.webp",
  "course-ielts-foundation.webp",
]) {
  await copyFile(
    path.join(root, "public/images", image),
    path.join(out, "images", image),
  );
}
await cp(path.join(root, "public/fonts"), path.join(out, "fonts"), {
  recursive: true,
});
await writeFile(
  path.join(out, "index.html"),
  `<!doctype html><html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ECORP LMS · Demo giao diện học viên</title><meta name="description" content="Demo giao diện ECORP LMS với dữ liệu mẫu để trải nghiệm và góp ý."><link rel="stylesheet" href="/app.css"></head><body><div id="root"></div><script src="/app.js" defer></script></body></html>`,
);
console.log("Built standalone synthetic UI demo.");
