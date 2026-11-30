import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The demo page: `npm run dev` / `npm run build:demo`.
export default defineConfig({
  root: "demo",
  base: "./",
  resolve: {
    alias: { "vocal-tract-viz": fileURLToPath(new URL("./src/index.ts", import.meta.url)) },
  },
  build: { outDir: "../demo-dist", emptyOutDir: true },
});
