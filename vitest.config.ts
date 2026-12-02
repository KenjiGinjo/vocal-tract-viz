import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "vocal-tract-viz/en-us": fileURLToPath(new URL("./src/en-us/index.ts", import.meta.url)),
      "vocal-tract-viz": fileURLToPath(new URL("./src/index.ts", import.meta.url)),
    },
  },
  test: { include: ["test/**/*.test.ts"] },
});
