import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import tailwind from "@tailwindcss/postcss";
import { fileURLToPath } from "node:url";

const r = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Builds the whole prototype into ONE self-contained HTML file (preview/dist/index.html)
export default defineConfig({
  root: r("."),
  plugins: [react(), viteSingleFile()],
  resolve: {
    alias: [
      { find: "next/link", replacement: r("./shims/next-link.tsx") },
      { find: "next/navigation", replacement: r("./shims/next-navigation.ts") },
      { find: /^@\//, replacement: r("../") },
    ],
  },
  css: { postcss: { plugins: [tailwind()] } },
  build: { outDir: r("./dist"), emptyOutDir: true, assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 },
  logLevel: "warn",
});
