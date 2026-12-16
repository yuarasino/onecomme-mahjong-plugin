import { describe, expect, test } from "vitest"
import plugin from "../src/plugin.ts"

describe("plugin", () => {
  test("プラグイン名が設定されていること", () => {
    expect(plugin.name).toBeTruthy()
  })
})
