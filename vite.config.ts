import { defineConfig, type Plugin } from "vite"

// ライブラリビルドは browser 扱いで node:fs を空オブジェクトに置き換える。
// わんコメは Node なので、保存ファイルを読む組み込みは require のまま残す。
const keepNodeBuiltins = (): Plugin => ({
  name: "keep-node-builtins",
  enforce: "pre",
  resolveId(id) {
    if (id === "node:fs" || id === "node:path") return { id, external: true }
    return null
  },
})

export default defineConfig({
  plugins: [keepNodeBuiltins()],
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
