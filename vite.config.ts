import { defineConfig } from "vite"

export default defineConfig({
  build: {
    lib: {
      entry: "src/plugin.ts",
      formats: ["cjs"],
      fileName: () => "plugin.js",
    },
    rolldownOptions: {
      output: {
        entryFileNames: "plugin.js",
        exports: "auto",
      },
    },
  },
})
