import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// US English chart → clip. Self-contained ESM; run after the model build.
export default defineConfig({
  build: {
    lib: {
      entry: fileURLToPath(new URL("./src/en-us/index.ts", import.meta.url)),
      fileName: () => "en-us.js",
      formats: ["es"],
    },
    outDir: "dist",
    emptyOutDir: false,
    sourcemap: true,
  },
});
