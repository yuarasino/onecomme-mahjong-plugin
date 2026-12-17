import type { Comment } from "@onecomme.com/onesdk/types/Comment"
import type { PluginAPI } from "@onecomme.com/onesdk/types/Plugin"
import { afterEach, describe, expect, test } from "vitest"
import plugin from "../src/plugin.ts"
import { clearTileStyleSource, TILE_STYLE_DEFAULTS } from "../src/tileStyle.ts"

afterEach(() => {
  clearTileStyleSource()
})

function apiWith(data: object): PluginAPI {
  const record = data as Record<string, unknown>
  return {
    dir: "",
    filepath: "",
    log: {} as PluginAPI["log"],
    store: {
      get: (key: string) => record[key],
      path: "",
    },
  } as PluginAPI
}

async function render(text: string): Promise<string> {
  const filterComment = plugin.filterComment
  if (!filterComment) throw new Error("filterComment がありません")
  const result = await filterComment(
    { data: { comment: text } } as Comment,
    undefined as never,
    null,
  )
  if (result === false) throw new Error("コメントが破棄されました")
  return result.data.comment
}

describe("plugin", () => {
  test("プラグイン名が設定されていること", () => {
    expect(plugin.name).toBeTruthy()
  })

  test("defaultState が牌のサイズと余白の初期値である", () => {
    expect(plugin.defaultState).toEqual({ ...TILE_STYLE_DEFAULTS })
    expect(plugin.defaultState).toEqual({
      paiWidth: "auto",
      paiHeight: "36px",
      paiMarginTop: "2px",
      paiMarginBottom: "2px",
      paiStartMarginLeft: "4px",
      paiEndMarginRight: "4px",
    })
  })

  test("init 前のコメントは初期のインライン style になる", async () => {
    const html = await render("1m")
    expect(html).toContain('class="pai"')
    expect(html).toContain(
      "width: auto !important; height: 36px !important; margin-top: 2px; margin-bottom: 2px",
    )
  })

  test("store の変更が次のコメントの style に反映される", async () => {
    const data = {
      paiHeight: "48px",
      paiStartMarginLeft: "9px",
      paiEndMarginRight: "7px",
    }
    plugin.init?.(apiWith(data), {})

    const plain = await render("1m")
    expect(plain).toContain("height: 48px !important")
    expect(plain).toContain("margin-top: 2px")
    expect(plain).not.toContain("margin-left")
    expect(plain).not.toContain("margin-right")

    const edged = await render("あ1mい")
    expect(edged).toContain("margin-left: 9px")
    expect(edged).toContain("margin-right: 7px")
    expect(edged).toContain("mjp-start")
    expect(edged).toContain("mjp-end")

    data.paiHeight = "60px"
    expect(await render("1m")).toContain("height: 60px !important")
  })

  test("store の危険な値では style 属性を壊さない", async () => {
    plugin.init?.(apiWith({ paiHeight: '36px"><script>alert(1)</script>' }), {})
    const html = await render("1m")
    expect(html.match(/<img\b/gu)).toHaveLength(1)
    expect(html).toContain("height: 36px !important")
    expect(html).not.toContain("script")
    expect(html).not.toContain("alert")
  })

  test("destroy 後は初期 style に戻る", async () => {
    plugin.init?.(apiWith({ paiHeight: "51px" }), {})
    expect(await render("1m")).toContain("height: 51px !important")
    plugin.destroy?.()
    const html = await render("1m")
    expect(html).toContain("height: 36px !important")
    expect(html).not.toContain("51px")
  })
})
