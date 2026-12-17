import { afterEach, describe, expect, test } from "vitest"
import convertMahjongTiles from "../src/logics/convertMahjongTiles.ts"
import {
  bindTileStyleStore,
  clearTileStyleStore,
  currentTileStyle,
  TILE_STYLE_DEFAULTS,
  type TileStyleStore,
  tileStyleFromRecord,
} from "../src/tileStyle.ts"

afterEach(() => {
  clearTileStyleStore()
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

  test("store の文字列をそのまま style に書く", () => {
    const style = tileStyleFromRecord({
      paiWidth: "24px",
      paiHeight: "48PX",
      paiMarginTop: "1rem",
      paiMarginBottom: "3px",
      paiStartMarginLeft: "8px",
      paiEndMarginRight: "6px",
    })
    const html = convertMahjongTiles("あ1mい", style)
    expect(html).toContain(
      'style="width: 24px !important; height: 48PX !important; margin-top: 1rem; margin-bottom: 3px; margin-left: 8px; margin-right: 6px"',
    )
    expect(html).toContain('class="pai mjp-start mjp-end"')
    expect(convertMahjongTiles("1m", style)).not.toContain("margin-left")
  })

  test("store.get を読むたびに呼び、次の値を style に書く", () => {
    let height = "41px"
    const store: TileStyleStore = {
      get: (key) => (key === "paiHeight" ? height : undefined),
    }
    bindTileStyleStore(store)
    expect(currentTileStyle().paiHeight).toBe("41px")
    height = "42px"
    expect(convertMahjongTiles("1m", currentTileStyle())).toContain(
      "height: 42px !important",
    )
  })
})
