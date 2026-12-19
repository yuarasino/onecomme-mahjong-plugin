import { describe, expect, test } from "vitest"
import convertMahjongTiles, {
  renderTokens,
  type Token,
  tokenize,
} from "../../src/logics/convertMahjongTiles.ts"
import * as consts from "../../src/meta.ts"

type Edge = "start" | "end" | "both" | "none"

function text(value: string): Token {
  return { type: "text", value }
}

function tile(id: string): Token {
  return { type: "tile", tile: id }
}

function sep(value = "-"): Token {
  return { type: "sep", value }
}

function img(id: string, edge: Edge = "none"): string {
  const classes = ["pai"]
  if (edge === "start" || edge === "both") classes.push("pai-start")
  if (edge === "end" || edge === "both") classes.push("pai-end")
  const src = `${consts.PLUGIN_WEB_EP}/images/${id}.png`
  return `<img src="${src}" alt="${id}" class="${classes.join(" ")}">`
}

function run(ids: string[], edge: Edge = "none"): string {
  return ids
    .map((id, index) => {
      const start = (edge === "start" || edge === "both") && index === 0
      const end =
        (edge === "end" || edge === "both") && index === ids.length - 1
      const current: Edge =
        start && end ? "both" : start ? "start" : end ? "end" : "none"
      return img(id, current)
    })
    .join("")
}

const honors = ["東", "南", "西", "北", "白", "發", "中"]

describe("tokenize", () => {
  test.each<[string, Token[]]>([
    ["123p45m", ["p1", "p2", "p3", "m4", "m5"].map((id) => tile(id))],
    ["t123p", [text("t123p")]],
    ["456pt", [text("456pt")]],
    ["123pt45m", [text("123pt45m")]],
    ["abc123mdef", [text("abc123mdef")]],
    ["100m", ["m1", "m0", "m0"].map((id) => tile(id))],
    ["v1.2m", [text("v1.2m")]],
    ["0m", [tile("m0")]],
    ["赤5p", [tile("p0")]],
    ["123z", ["z1", "z2", "z3"].map((id) => tile(id))],
    ["0z", [text("0z")]],
    ["8z", [text("8z")]],
    ["9z", [text("9z")]],
    ["赤5z", [text("赤5z")]],
    ["ｒ五z", [text("ｒ五z")]],
    ["10z", [text("10z")]],
    ["18z", [text("18z")]],
    [
      "東南西北白發中",
      ["z1", "z2", "z3", "z4", "z5", "z6", "z7"].map((id) => tile(id)),
    ],
    ["発", [tile("z6")]],
    ["發", [tile("z6")]],
    ["発發発", ["z6", "z6", "z6"].map((id) => tile(id))],
    [
      "東南西北白発中",
      ["z1", "z2", "z3", "z4", "z5", "z6", "z7"].map((id) => tile(id)),
    ],
    ["出発した", [text("出"), tile("z6"), text("した")]],
    ["1発", [text("1発")]],
    ["発1", [text("発1")]],
    ["t発", [text("t発")]],
    ["発t", [text("発t")]],
    ["コーヒー", [text("コーヒー")]],
    ["ラーメン", [text("ラーメン")]],
    ["東ー南", [tile("z1"), sep(), tile("z2")]],
    ["東ーコーヒー", [tile("z1"), text("ーコーヒー")]],
    ["ー東", [text("ー"), tile("z1")]],
    ["東コーヒー", [tile("z1"), text("コーヒー")]],
    [
      "123p 45m",
      [tile("p1"), tile("p2"), tile("p3"), text(" "), tile("m4"), tile("m5")],
    ],
    [
      "テスト123pテスト",
      [text("テスト"), tile("p1"), tile("p2"), tile("p3"), text("テスト")],
    ],
    ["1mr5p", [tile("m1"), tile("p0")]],
    ["1-2m", [tile("m1"), sep(), tile("m2")]],
    ["1ー２ｍ", [tile("m1"), sep(), tile("m2")]],
    ["一二三萬", [tile("m1"), tile("m2"), tile("m3")]],
    ["一二三万", [tile("m1"), tile("m2"), tile("m3")]],
    ["1万", [tile("m1")]],
    ["１万", [tile("m1")]],
    ["一万", [tile("m1")]],
    ["〇万", [tile("m0")]],
    ["0万", [tile("m0")]],
    ["赤5万", [tile("m0")]],
    ["赤五万", [tile("m0")]],
    ["ｒ五万", [tile("m0")]],
    ["r5万", [tile("m0")]],
    ["万", [text("万")]],
    ["萬", [text("萬")]],
    ["1万2", [text("1万2")]],
    ["t1万", [text("t1万")]],
    ["1万t", [text("1万t")]],
    ["(1万)", [text("(1万)")]],
    ["ｒ五筒", [tile("p0")]],
    ["赤五索", [tile("s0")]],
    ["〇萬", [tile("m0")]],
    ["12mp", [text("12mp")]],
    ["12zp", [text("12zp")]],
    ["1mp", [text("1mp")]],
    ["1mr", [text("1mr")]],
    ["二m", [text("二m")]],
    ["赤五m", [text("赤五m")]],
    [
      "https://example.com/123p45m?q=1&amp;y=9z",
      [text("https://example.com/123p45m?q=1&amp;y=9z")],
    ],
    [
      "see https://example.com/12m now",
      [text("see https://example.com/12m now")],
    ],
    [
      "http://example.com/a?x=1&amp;y=2m 3s",
      [text("http://example.com/a?x=1&amp;y=2m "), tile("s3")],
    ],
    ["1mhttps://example.com/2p", [text("1mhttps://example.com/2p")]],
    ["123p45mt", [text("123p45mt")]],
    ["a東1mb", [text("a東1mb")]],
  ])("トークン化: %s", (input, expected) => {
    expect(tokenize(input)).toEqual(expected)
  })

  test("漢数字の字牌は1文字ずつ牌になる", () => {
    for (const [index, char] of honors.entries()) {
      expect(tokenize(char)).toEqual([tile(`z${index + 1}`)])
    }
  })
})

describe("renderTokens", () => {
  test("前後の文字に接する塊だけ余白クラスが付く", () => {
    const actual = renderTokens([
      text("あ"),
      tile("m1"),
      tile("m2"),
      sep(),
      tile("m3"),
      text("い"),
    ])
    expect(actual).toBe(
      `あ${img("m1", "start")}${img("m2")}-${img("m3", "end")}い`,
    )
  })

  test("タグに接する側へ余白クラスが付く", () => {
    const actual = renderTokens([
      { type: "tag", value: "<br>" },
      tile("z1"),
      tile("z2"),
      text(" "),
    ])
    expect(actual).toBe(`<br>${img("z1", "start")}${img("z2")} `)
  })

  test("コメント全体が牌だけのときは余白クラスを付けない", () => {
    expect(renderTokens([tile("p1"), tile("p2")])).toBe(
      `${img("p1")}${img("p2")}`,
    )
  })
})

describe("convertMahjongTiles", () => {
  test.each<[string, string]>([
    ["123p45m", run(["p1", "p2", "p3", "m4", "m5"])],
    ["t123p", "t123p"],
    ["456pt", "456pt"],
    ["123pt45m", "123pt45m"],
    ["abc123mdef", "abc123mdef"],
    ["100m", run(["m1", "m0", "m0"])],
    ["v1.2m", "v1.2m"],
    ["0m", img("m0")],
    ["赤5p", img("p0")],
    ["赤５ｍ", img("m0")],
    ["r5s", img("s0")],
    ["ｒ５ｐ", img("p0")],
    ["123z", run(["z1", "z2", "z3"])],
    ["１２ｚ", run(["z1", "z2"])],
    ["0z", "0z"],
    ["8z", "8z"],
    ["9z", "9z"],
    ["赤5z", "赤5z"],
    ["０ｚ", "０ｚ"],
    ["８ｚ", "８ｚ"],
    ["９ｚ", "９ｚ"],
    ["08z", "08z"],
    ["10z", "10z"],
    ["18z", "18z"],
    ["r5z", "r5z"],
    ["123p 45m", `${run(["p1", "p2", "p3"])} ${run(["m4", "m5"])}`],
    ["テスト123pテスト", `テスト${run(["p1", "p2", "p3"], "both")}テスト`],
    ["テスト1m2zテスト", `テスト${run(["m1", "z2"], "both")}テスト`],
    ["テスト1m２筒テスト", `テスト${run(["m1", "p2"], "both")}テスト`],
    ["テスト1m南テスト", `テスト${run(["m1", "z2"], "both")}テスト`],
    ["テスト1赤5mテスト", `テスト${run(["m1", "m0"], "both")}テスト`],
    ["テスト1mr5pテスト", `テスト${run(["m1", "p0"], "both")}テスト`],
    ["テスト1萬ｒ五筒テスト", `テスト${run(["m1", "p0"], "both")}テスト`],
    [
      "テスト1ー２ｍテスト",
      `テスト${img("m1", "start")}-${img("m2", "end")}テスト`,
    ],
    [
      "テスト1ー二萬テスト",
      `テスト${img("m1", "start")}-${img("m2", "end")}テスト`,
    ],
    [
      "テスト東ー南テスト",
      `テスト${img("z1", "start")}-${img("z2", "end")}テスト`,
    ],
    ["東ー南", `${img("z1")}-${img("z2")}`],
    ["東南西北白發中", run(["z1", "z2", "z3", "z4", "z5", "z6", "z7"])],
    ["東南西北白発中", run(["z1", "z2", "z3", "z4", "z5", "z6", "z7"])],
    ["発", img("z6")],
    ["發", img("z6")],
    ["発發発", run(["z6", "z6", "z6"])],
    ["出発した", `出${img("z6", "both")}した`],
    ["1万", img("m1")],
    ["１万", img("m1")],
    ["一万", img("m1")],
    ["一二三万", run(["m1", "m2", "m3"])],
    ["〇万", img("m0")],
    ["0万", img("m0")],
    ["赤5万", img("m0")],
    ["赤五万", img("m0")],
    ["ｒ五万", img("m0")],
    ["r5万", img("m0")],
    ["万", "万"],
    ["萬", "萬"],
    ["1万2", "1万2"],
    ["t1万", "t1万"],
    ["1万t", "1万t"],
    ["(1万)", "(1万)"],
    ["1発", "1発"],
    ["発1", "発1"],
    ["t発", "t発"],
    ["発t", "発t"],
    ["コーヒー", "コーヒー"],
    ["ラーメン", "ラーメン"],
    ["東ーコーヒー", `${img("z1", "end")}ーコーヒー`],
    ["コーヒー東", `コーヒー${img("z1", "start")}`],
    ["12mp", "12mp"],
    ["12zp", "12zp"],
    ["1mp", "1mp"],
    ["1mr", "1mr"],
    ["二m", "二m"],
    ["一二萬", run(["m1", "m2"])],
    ["〇筒", img("p0")],
    ["https://example.com/123p", "https://example.com/123p"],
    [
      "テストhttps://example.com/12mテスト",
      "テストhttps://example.com/12mテスト",
    ],
    ["http://example.com/a?x=1&amp;y=2m", "http://example.com/a?x=1&amp;y=2m"],
    [
      "https://example.com/123p45m?q=1&amp;y=9z 1m",
      `https://example.com/123p45m?q=1&amp;y=9z ${img("m1", "start")}`,
    ],
    ["1mhttps://example.com/2p", "1mhttps://example.com/2p"],
    ["1m https://example.com/2p", `${img("m1", "end")} https://example.com/2p`],
  ])("変換: %s", (input, expected) => {
    expect(convertMahjongTiles(input)).toBe(expected)
    expect(convertMahjongTiles(input)).not.toContain("undefined")
  })

  test("漢数字の字牌は1文字でも変換し、発も發と同じ z6 になる", () => {
    for (const [index, char] of honors.entries()) {
      expect(convertMahjongTiles(`前${char}後`)).toBe(
        `前${img(`z${index + 1}`, "both")}後`,
      )
    }
    expect(convertMahjongTiles("前発後")).toBe(`前${img("z6", "both")}後`)
    expect(convertMahjongTiles("出発した")).toBe(`出${img("z6", "both")}した`)
  })

  test("牌が無ければ文字列を無加工で返す", () => {
    const samples = [
      "",
      "ただのコメント",
      "コーヒーとラーメン",
      "テスト&lt;style&gt;* { color: red; }&lt;/style&gt;テスト",
      "テスト<span>&lt;style&gt;* { color: red; }&lt;/style&gt;</span>テスト",
      "a&amp;b",
      `<span title="a>b">発</span>`,
      "<!-- 東 -->筒",
      "<!-- 発 -->",
      "<!-- 万 -->",
      "ただの万コメント",
    ]
    for (const sample of samples) {
      expect(convertMahjongTiles(sample)).toBe(sample)
      expect(convertMahjongTiles(sample)).not.toContain("pai-")
    }
  })

  test("牌を変換してもテキストを span で包まない", () => {
    const actual = convertMahjongTiles("テスト123p45mテスト")
    expect(actual).not.toContain("<span")
    expect(actual).not.toContain("margin")
    expect(actual).toContain("pai-start")
    expect(actual).toContain("pai-end")
  })

  test.each<[string, string]>([
    ["1m2p", run(["m1", "p2"])],
    ["テスト1m", `テスト${img("m1", "start")}`],
    ["1mテスト", `${img("m1", "end")}テスト`],
    ["テスト1mテスト", `テスト${img("m1", "both")}テスト`],
    ["あ12mい", `あ${run(["m1", "m2"], "both")}い`],
    ["1mテスト2p", `${img("m1", "end")}テスト${img("p2", "start")}`],
    ["1m 2p", `${img("m1")} ${img("p2")}`],
    [" 1m", ` ${img("m1")}`],
    ["1m ", `${img("m1")} `],
    ["<span>x</span>1m", `<span>x</span>${img("m1", "start")}`],
    ["1m<span>x</span>", `${img("m1", "end")}<span>x</span>`],
    ["<b>x</b>12m<i>y</i>", `<b>x</b>${run(["m1", "m2"], "both")}<i>y</i>`],
    ["<br>1m", `<br>${img("m1", "start")}`],
    ["1m<br/>", `${img("m1", "end")}<br/>`],
    [
      `<span title="a>b">1m</span>2p`,
      `<span title="a>b">1m</span>${img("p2", "start")}`,
    ],
    [
      `<a href="https://example.com/123p">link</a>南`,
      `<a href="https://example.com/123p">link</a>${img("z2", "start")}`,
    ],
    ["前<span>1m</span>2p後", `前<span>1m</span>${img("p2", "both")}後`],
    [
      `前<a href="https://example.com/1m">ここ</a>後`,
      `前<a href="https://example.com/1m">ここ</a>後`,
    ],
    [
      "<div><span>東</span>南</div>西",
      `<div><span>東</span>南</div>${img("z3", "start")}`,
    ],
    ["<!-- 東 -->南", `<!-- 東 -->${img("z2", "start")}`],
    ["<!-- 東 -->発", `<!-- 東 -->${img("z6", "start")}`],
    [`<span title="a>b">発</span>`, `<span title="a>b">発</span>`],
    [`<span>1万</span>`, `<span>1万</span>`],
    ["テスト1万テスト", `テスト${img("m1", "both")}テスト`],
    ["<span>1m", "<span>1m"],
    [
      `テスト<img src="https://example.com/12m">1mテスト`,
      `テスト<img src="https://example.com/12m">${img("m1", "both")}テスト`,
    ],
    ["テスト&lt;1m&gt;テスト", "テスト&lt;1m&gt;テスト"],
    ["テスト&amp;1m", "テスト&amp;1m"],
  ])("HTMLと余白: %s", (input, expected) => {
    expect(convertMahjongTiles(input)).toBe(expected)
  })

  test("2回変換しても結果が変わらない", () => {
    const once = convertMahjongTiles("テスト1m<b>2p</b>東ー南")
    expect(convertMahjongTiles(once)).toBe(once)
  })
})

describe("空白以外の半角文字が隣接しているとき", () => {
  test.each<[string, Token[]]>([
    ["v1.2m", [text("v1.2m")]],
    ["1.2m", [text("1.2m")]],
    ["v1.2m3p", [text("v1.2m3p")]],
    ["1m2", [text("1m2")]],
    ["123m456", [text("123m456")]],
    ["1m2p3", [text("1m2p3")]],
    ["1東", [text("1東")]],
    ["東1", [text("東1")]],
    ["1発", [text("1発")]],
    ["発1", [text("発1")]],
    ["1万2", [text("1万2")]],
    ["(1万)", [text("(1万)")]],
    ["(1m)", [text("(1m)")]],
    ["1m.", [text("1m.")]],
    ["1m!", [text("1m!")]],
    ["-1m", [text("-1m")]],
    ["1m-", [text("1m-")]],
    ["1m-2", [text("1m-2")]],
    ["-東", [text("-東")]],
    ["東-", [text("東-")]],
    ["1p2P", [text("1p2P")]],
    ["1pP", [text("1pP")]],
    ["!1m", [text("!1m")]],
    ["1m~", [text("1m~")]],
    ["テスト&lt;1m&gt;テスト", [text("テスト&lt;1m&gt;テスト")]],
    ["テスト&amp;1m", [text("テスト&amp;1m")]],
    ["1m 2p", [tile("m1"), text(" "), tile("p2")]],
    [" 1m", [text(" "), tile("m1")]],
    ["1m ", [tile("m1"), text(" ")]],
    ["1m\t2p", [tile("m1"), text("\t"), tile("p2")]],
    ["\n1m", [text("\n"), tile("m1")]],
    ["1m\n", [tile("m1"), text("\n")]],
    ["（1m）", [text("（"), tile("m1"), text("）")]],
    ["1m。", [tile("m1"), text("。")]],
    ["1m！", [tile("m1"), text("！")]],
    ["「東」", [text("「"), tile("z1"), text("」")]],
    ["？1m", [text("？"), tile("m1")]],
    ["1m２", [tile("m1"), text("２")]],
    ["２東", [text("２"), tile("z1")]],
    ["東２", [tile("z1"), text("２")]],
    ["東1m", [tile("z1"), tile("m1")]],
    ["1m2p", [tile("m1"), tile("p2")]],
    ["123m456p", ["m1", "m2", "m3", "p4", "p5", "p6"].map((id) => tile(id))],
    ["123m 456", [tile("m1"), tile("m2"), tile("m3"), text(" 456")]],
    ["1-2m", [tile("m1"), sep(), tile("m2")]],
    ["1m-2p", [tile("m1"), sep(), tile("p2")]],
    ["東-南", [tile("z1"), sep(), tile("z2")]],
    ["－1m", [text("－"), tile("m1")]],
    ["1m－", [tile("m1"), text("－")]],
    ["\u007f1m", [text("\u007f"), tile("m1")]],
    ["1m\u007f", [tile("m1"), text("\u007f")]],
  ])("トークン化: %s", (input, expected) => {
    expect(tokenize(input)).toEqual(expected)
  })

  test.each<[string, string]>([
    ["v1.2m", "v1.2m"],
    ["1.2m", "1.2m"],
    ["v1.2m3p", "v1.2m3p"],
    ["1m2", "1m2"],
    ["123m456", "123m456"],
    ["1m2p3", "1m2p3"],
    ["1東", "1東"],
    ["東1", "東1"],
    ["1発", "1発"],
    ["発1", "発1"],
    ["1万2", "1万2"],
    ["(1万)", "(1万)"],
    ["(1m)", "(1m)"],
    ["1m.", "1m."],
    ["1m!", "1m!"],
    ["-1m", "-1m"],
    ["1m-", "1m-"],
    ["1m-2", "1m-2"],
    ["-東", "-東"],
    ["東-", "東-"],
    ["1p2P", "1p2P"],
    ["1pP", "1pP"],
    ["!1m", "!1m"],
    ["1m~", "1m~"],
    ["テスト&lt;1m&gt;テスト", "テスト&lt;1m&gt;テスト"],
    ["テスト&amp;1m", "テスト&amp;1m"],
    ["1m 2p", `${img("m1")} ${img("p2")}`],
    [" 1m", ` ${img("m1")}`],
    ["1m ", `${img("m1")} `],
    ["1m\t2p", `${img("m1")}\t${img("p2")}`],
    ["\n1m", `\n${img("m1")}`],
    ["1m\n", `${img("m1")}\n`],
    ["（1m）", `（${img("m1", "both")}）`],
    ["1m。", `${img("m1", "end")}。`],
    ["1m！", `${img("m1", "end")}！`],
    ["「東」", `「${img("z1", "both")}」`],
    ["？1m", `？${img("m1", "start")}`],
    ["1m２", `${img("m1", "end")}２`],
    ["２東", `２${img("z1", "start")}`],
    ["東２", `${img("z1", "end")}２`],
    ["東1m", run(["z1", "m1"])],
    ["1m2p", run(["m1", "p2"])],
    ["123p45m", run(["p1", "p2", "p3", "m4", "m5"])],
    ["100m", run(["m1", "m0", "m0"])],
    ["123m456p", run(["m1", "m2", "m3", "p4", "p5", "p6"])],
    ["123m 456", `${run(["m1", "m2", "m3"], "end")} 456`],
    ["1-2m", `${img("m1")}-${img("m2")}`],
    ["1m-2p", `${img("m1")}-${img("p2")}`],
    ["東-南", `${img("z1")}-${img("z2")}`],
    ["東ー南", `${img("z1")}-${img("z2")}`],
    ["－1m", `－${img("m1", "start")}`],
    ["1m－", `${img("m1", "end")}－`],
    ["\u007f1m", `\u007f${img("m1", "start")}`],
    ["1m\u007f", `${img("m1", "end")}\u007f`],
    ["<span>x</span>1m", `<span>x</span>${img("m1", "start")}`],
    ["<br>1m", `<br>${img("m1", "start")}`],
    ["1m<br/>", `${img("m1", "end")}<br/>`],
  ])("変換: %s", (input, expected) => {
    expect(convertMahjongTiles(input)).toBe(expected)
  })
})
