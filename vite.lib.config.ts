import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The library: ESM + a single-file UMD (global `VocalTract`).
export default defineConfig({
  build: {
    lib: {
      entry: fileURLToPath(new URL("./src/index.ts", import.meta.url)),
      name: "VocalTract",
      fileName: "vocal-tract-viz",
      formats: ["es", "umd"],
    },
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: true,
  },
});
