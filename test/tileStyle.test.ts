import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, test } from "vitest"
import convertMahjongTiles from "../src/logics/convertMahjongTiles.ts"
import {
  bindTileStyleSource,
  clearTileStyleSource,
  currentTileStyle,
  TILE_STYLE_DEFAULTS,
  type TileStyleSource,
  tileStyleFromRecord,
} from "../src/tileStyle.ts"

const temps: string[] = []

function makeTemp(): string {
  const dir = mkdtempSync(join(tmpdir(), "mjp-style-"))
  temps.push(dir)
  return dir
}

function source(
  read: TileStyleSource["read"],
  path: string | undefined,
  dir: string | undefined,
): TileStyleSource {
  return { read, path, dir }
}

afterEach(() => {
  clearTileStyleSource()
  for (const dir of temps.splice(0)) {
    rmSync(dir, { recursive: true, force: true })
  }
})

describe("tileStyle", () => {
  test("初期値はこれまでの CSS と同じ", () => {
    expect(TILE_STYLE_DEFAULTS).toEqual({
      paiWidth: "auto",
      paiHeight: "36px",
      paiMarginTop: "2px",
      paiMarginBottom: "2px",
      paiStartMarginLeft: "4px",
      paiEndMarginRight: "4px",
    })
    expect(currentTileStyle()).toEqual(TILE_STYLE_DEFAULTS)
  })

  test("初期状態の牌はインライン style を持ち、接しない牌に左右余白は付かない", () => {
    const html = convertMahjongTiles("1m")
    expect(html).toContain('class="pai"')
    expect(html).toContain(
      'style="width: auto !important; height: 36px !important; margin-top: 2px; margin-bottom: 2px"',
    )
    expect(html).not.toContain("margin-left")
    expect(html).not.toContain("margin-right")
  })

  test("文字に接する牌だけ左右の余白が付く", () => {
    const html = convertMahjongTiles("あ1mい")
    expect(html).toContain('class="pai mjp-start mjp-end"')
    expect(html).toContain("margin-left: 4px")
    expect(html).toContain("margin-right: 4px")
  })

  test("指定のないキーは初期値のまま", () => {
    expect(tileStyleFromRecord({ paiHeight: "48px" })).toEqual({
      ...TILE_STYLE_DEFAULTS,
      paiHeight: "48px",
    })
  })

  test.each([
    ["48px", "48px"],
    ["48PX", "48px"],
    ["  2.5rem  ", "2.5rem"],
    ["10%", "10%"],
    ["-4px", "-4px"],
    [".5em", ".5em"],
    ["0", "0"],
    ["auto", "auto"],
    ["Auto", "auto"],
    ["fit-content", "fit-content"],
    ["36px !important", "36px"],
    ["36 px", "36px"],
  ])("paiHeight %s は %s になる", (input, expected) => {
    expect(tileStyleFromRecord({ paiHeight: input }).paiHeight).toBe(expected)
  })

  test.each([
    ['36px"><script>alert(1)</script>'],
    ["36px; color: red"],
    ["url(https://evil.example)"],
    ["expression(alert(1))"],
    ["36px\nbackground:url(//evil)"],
    ["</style>"],
    ["calc(36px)"],
    ["var(--x)"],
    ["36"],
    ["+36px"],
    ["36px\\22"],
  ])("危険な paiHeight は初期値に戻る: %s", (input) => {
    const style = tileStyleFromRecord({ paiHeight: input })
    expect(style.paiHeight).toBe("36px")
    const html = convertMahjongTiles("1m", style)
    expect(html.match(/<img\b/gu)).toHaveLength(1)
    expect(html).toContain("height: 36px !important")
    expect(html).not.toContain("script")
    expect(html).not.toContain("onerror")
    expect(html).not.toContain("url(")
  })

  test.each([36, null, undefined, {}, [], true])(
    "文字列でない paiHeight は初期値になる",
    (input) => {
      expect(tileStyleFromRecord({ paiHeight: input }).paiHeight).toBe("36px")
    },
  )

  test("各キーが対応する style になる", () => {
    const style = tileStyleFromRecord({
      paiWidth: "24px",
      paiHeight: "48px",
      paiMarginTop: "1px",
      paiMarginBottom: "3px",
      paiStartMarginLeft: "8px",
      paiEndMarginRight: "6px",
    })
    const html = convertMahjongTiles("あ1mい", style)
    expect(html).toContain(
      'style="width: 24px !important; height: 48px !important; margin-top: 1px; margin-bottom: 3px; margin-left: 8px; margin-right: 6px"',
    )
    expect(html).toContain('class="pai mjp-start mjp-end"')
    expect(convertMahjongTiles("1m", style)).not.toContain("margin-left")
  })

  test("store の値を読み直し、次の取得で変わる", () => {
    let height = "41px"
    bindTileStyleSource(
      source(
        (key) => (key === "paiHeight" ? height : undefined),
        undefined,
        undefined,
      ),
    )
    expect(currentTileStyle().paiHeight).toBe("41px")
    height = "42px"
    expect(convertMahjongTiles("1m", currentTileStyle())).toContain(
      "height: 42px !important",
    )
  })

  test("state.json を保存し直すと次の style が変わる", () => {
    const dir = makeTemp()
    const file = join(dir, "state.json")
    writeFileSync(file, JSON.stringify({ paiHeight: "40px" }))
    bindTileStyleSource(source(() => "10px", file, dir))
    expect(convertMahjongTiles("1m", currentTileStyle())).toContain(
      "height: 40px !important",
    )
    writeFileSync(file, JSON.stringify({ paiHeight: "55px" }))
    expect(convertMahjongTiles("1m", currentTileStyle())).toContain(
      "height: 55px !important",
    )
  })

  test("store.path の JSON を state.json より優先する", () => {
    const dir = makeTemp()
    writeFileSync(
      join(dir, "state.json"),
      JSON.stringify({ paiHeight: "11px" }),
    )
    const storeFile = join(dir, "config.json")
    writeFileSync(storeFile, JSON.stringify({ paiHeight: "22px" }))
    bindTileStyleSource(source(() => "33px", storeFile, dir))
    expect(currentTileStyle().paiHeight).toBe("22px")
  })

  test("store.path がまだ無いときはプラグインフォルダの state.json を読む", () => {
    const dir = makeTemp()
    writeFileSync(
      join(dir, "state.json"),
      JSON.stringify({ paiHeight: "27px" }),
    )
    bindTileStyleSource(source(() => "33px", join(dir, "missing.json"), dir))
    expect(currentTileStyle().paiHeight).toBe("27px")
  })

  test("壊れた store ファイルは get に戻る", () => {
    const dir = makeTemp()
    const storeFile = join(dir, "config.json")
    writeFileSync(storeFile, "{")
    writeFileSync(
      join(dir, "state.json"),
      JSON.stringify({ paiHeight: "27px" }),
    )
    bindTileStyleSource(
      source(
        (key) => (key === "paiHeight" ? "29px" : undefined),
        storeFile,
        dir,
      ),
    )
    expect(currentTileStyle().paiHeight).toBe("29px")
  })

  test("UTF-8 BOM と UTF-16 の state.json を読める", () => {
    const dir = makeTemp()
    const utf8 = join(dir, "utf8.json")
    writeFileSync(utf8, `\uFEFF${JSON.stringify({ paiHeight: "31px" })}`)
    bindTileStyleSource(source(() => undefined, utf8, undefined))
    expect(currentTileStyle().paiHeight).toBe("31px")

    const utf16 = join(dir, "utf16.json")
    writeFileSync(
      utf16,
      Buffer.from(`\uFEFF${JSON.stringify({ paiHeight: "32px" })}`, "utf16le"),
    )
    bindTileStyleSource(source(() => undefined, utf16, undefined))
    expect(currentTileStyle().paiHeight).toBe("32px")
  })

  test("store の読み取りに失敗しても初期値で牌を出す", () => {
    bindTileStyleSource(
      source(
        () => {
          throw new Error("fail")
        },
        undefined,
        undefined,
      ),
    )
    expect(currentTileStyle().paiHeight).toBe("36px")
  })

  test("CSS ファイルはサイズと余白のルールを持たない", () => {
    const css = readFileSync(
      new URL("../public/onecomme-mahjong-plugin.css", import.meta.url),
      "utf8",
    )
    expect(css).not.toMatch(/height\s*:/)
    expect(css).not.toMatch(/margin/i)
    expect(css).not.toMatch(/width\s*:/)
    expect(css).toContain("state.json")
    expect(css).toContain("@import")
  })
})
