import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      obsidian: fileURLToPath(new URL("./tests/_stubs/obsidian.ts", import.meta.url)),
    },
  },
  test: {
    setupFiles: ["./tests/_setup/domHelpers.ts"],
  },
});
