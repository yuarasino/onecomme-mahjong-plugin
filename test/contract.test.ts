import { readFileSync } from "node:fs"
import { describe, expect, test } from "vitest"
import pkg from "../package.json" with { type: "json" }

describe("phase 2b contract", () => {
  test("HTML パーサ依存を持たない", () => {
    const deps = {
      ...pkg.dependencies,
      ...pkg.devDependencies,
    }
    expect(deps).not.toHaveProperty("htmlparser2")
    expect(deps).not.toHaveProperty("domhandler")
    expect(deps).not.toHaveProperty("dom-serializer")
  })

  test("牌画像の余白クラスが CSS に定義されている", () => {
    const css = readFileSync(
      new URL("../public/onecomme-mahjong-plugin.css", import.meta.url),
      "utf8",
    )
    expect(css).toContain(".pai")
    expect(css).toContain(".mjp-start")
    expect(css).toContain(".mjp-end")
    expect(css).toContain("margin-left: 4px")
    expect(css).toContain("margin-right: 4px")
    expect(css).toContain("height: 36px")
    expect(css).not.toMatch(/\.margin\b/)
  })
})
