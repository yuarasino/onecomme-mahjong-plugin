import { PLUGIN_WEB_EP } from "../meta.ts"
import {
  TILE_STYLE_DEFAULTS,
  type TileStyle,
  tileStyleFromRecord,
} from "../tileStyle.ts"
import { splitHtml } from "../utils/splitHtml.ts"

export type Token =
  | { type: "text"; value: string }
  | { type: "tag"; value: string }
  | { type: "sep"; value: string }
  | { type: "tile"; tile: string }

type Suit = "m" | "p" | "s" | "z"

type RankTok = {
  rank: string
  hanOnly: boolean
  kanji: boolean
}

type SuitTok = {
  suit: Suit
  han: boolean
}

type Group = {
  end: number
  parts: Token[]
  invalid?: boolean
}

const DIGIT_RANK: Record<string, string> = {
  "0": "0",
  "1": "1",
  "2": "2",
  "3": "3",
  "4": "4",
  "5": "5",
  "6": "6",
  "7": "7",
  "8": "8",
  "9": "9",
  "０": "0",
  "１": "1",
  "２": "2",
  "３": "3",
  "４": "4",
  "５": "5",
  "６": "6",
  "７": "7",
  "８": "8",
  "９": "9",
}

const KANJI_RANK: Record<string, string> = {
  〇: "0",
  一: "1",
  二: "2",
  三: "3",
  四: "4",
  五: "5",
  六: "6",
  七: "7",
  八: "8",
  九: "9",
}

/** 發のみ。発（新字体）は一般語に多いので対象外。 */
const HONOR_RANK: Record<string, string> = {
  東: "1",
  南: "2",
  西: "3",
  北: "4",
  白: "5",
  發: "6",
  中: "7",
}

const SUIT_TABLE: Record<string, SuitTok> = {
  m: { suit: "m", han: false },
  p: { suit: "p", han: false },
  s: { suit: "s", han: false },
  z: { suit: "z", han: false },
  ｍ: { suit: "m", han: false },
  ｐ: { suit: "p", han: false },
  ｓ: { suit: "s", han: false },
  ｚ: { suit: "z", han: false },
  萬: { suit: "m", han: true },
  筒: { suit: "p", han: true },
  索: { suit: "s", han: true },
}

/** 既存の赤5表記。五を含むものは漢字スート（萬筒索）のときだけ有効。 */
const RED_TOKENS: { raw: string; hanOnly: boolean }[] = [
  { raw: "赤五", hanOnly: true },
  { raw: "ｒ五", hanOnly: true },
  { raw: "赤5", hanOnly: false },
  { raw: "赤５", hanOnly: false },
  { raw: "ｒ５", hanOnly: false },
  { raw: "r5", hanOnly: false },
]

/** `-` `－` `ー` `‐` `―`。牌と牌の間にあるときだけ区切りにする。 */
const SEPARATORS = new Set(["-", "－", "ー", "‐", "―"])

const URL_PATTERN = /^https?:\/\/[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+/

/**
 * テキストを牌・区切り・それ以外に分ける。HTML は解釈しない。
 * URL はテキストのまま保護する。牌ブロックの直前直後が ASCII 英字なら変換しない。
 */
export function tokenize(input: string): Token[] {
  const tokens: Token[] = []
  let index = 0
  while (index < input.length) {
    const url = matchUrl(input, index)
    if (url) {
      pushText(tokens, url)
      index += url.length
      continue
    }
    const block = scanTileBlock(input, index)
    if (block) {
      const before = index > 0 ? input[index - 1] : ""
      const after = block.end < input.length ? input[block.end] : ""
      const blocked =
        block.invalid || isAsciiLetter(before) || isAsciiLetter(after)
      if (blocked) pushText(tokens, input.slice(index, block.end))
      else appendParts(tokens, block.parts)
      index = block.end
      continue
    }
    const start = index
    index++
    while (index < input.length && !isCandidate(input, index)) index++
    pushText(tokens, input.slice(start, index))
  }
  return tokens
}

/**
 * トークンを HTML にする。連続する牌の塊だけに余白クラスを付ける。
 * 空白だけのテキストは前後の余白対象にしない。
 * サイズと余白は style を img の style 属性へ書く。
 */
export function renderTokens(
  tokens: Token[],
  style: TileStyle = TILE_STYLE_DEFAULTS,
): string {
  const safe = tileStyleFromRecord(style)
  const extras = tileExtras(tokens)
  return tokens
    .map((token, index) => {
      if (token.type === "tile") {
        return renderTile(token.tile, extras[index] ?? "", safe)
      }
      return token.value
    })
    .join("")
}

/**
 * コメント中の麻雀牌を画像に置き換える。
 * 牌が1つもなければ、入力をそのまま返す。
 */
export default function convertMahjongTiles(
  input: string,
  style: TileStyle = TILE_STYLE_DEFAULTS,
): string {
  const tokens: Token[] = []
  for (const part of splitHtml(input)) {
    if (part.type === "tag") {
      tokens.push({ type: "tag", value: part.value })
      continue
    }
    tokens.push(...tokenize(part.value))
  }
  if (!tokens.some((token) => token.type === "tile")) return input
  return renderTokens(tokens, style)
}

function matchUrl(source: string, index: number): string | null {
  if (source[index] !== "h") return null
  return URL_PATTERN.exec(source.slice(index))?.[0] ?? null
}

function isCandidate(source: string, index: number): boolean {
  const char = source[index]
  if (!char) return false
  if (char === "h" || char === "r" || char === "ｒ" || char === "赤")
    return true
  return char in DIGIT_RANK || char in KANJI_RANK || char in HONOR_RANK
}

function isAsciiLetter(char: string | undefined): boolean {
  if (!char) return false
  const code = char.charCodeAt(0)
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122)
}

function scanTileBlock(source: string, index: number): Group | null {
  const first = parseGroup(source, index)
  if (!first) return null
  if (first.invalid) return { end: first.end, parts: [], invalid: true }

  const parts = [...first.parts]
  let pos = first.end
  while (pos < source.length) {
    const sep = readSeparators(source, pos)
    if (sep) {
      const next = parseGroup(source, pos + sep.length)
      if (next && !next.invalid) {
        parts.push({ type: "sep", value: normalizeSeps(sep) })
        parts.push(...next.parts)
        pos = next.end
        continue
      }
    }
    const next = parseGroup(source, pos)
    if (!next || next.invalid) break
    parts.push(...next.parts)
    pos = next.end
  }
  return { end: pos, parts }
}

function parseGroup(source: string, index: number): Group | null {
  return parseSuitedGroup(source, index) ?? parseHonorGroup(source, index)
}

function parseSuitedGroup(source: string, start: number): Group | null {
  const first = parseRank(source, start)
  if (!first) return null
  const ranks = [first.rank]
  const gaps: string[] = []
  let pos = first.end
  while (pos < source.length) {
    const sep = readSeparators(source, pos)
    if (sep) {
      const next = parseRank(source, pos + sep.length)
      if (next) {
        gaps.push(normalizeSeps(sep))
        ranks.push(next.rank)
        pos = next.end
        continue
      }
    }
    const next = parseRank(source, pos)
    if (next) {
      gaps.push("")
      ranks.push(next.rank)
      pos = next.end
      continue
    }
    break
  }
  const suit = parseSuit(source, pos)
  if (!suit) return null
  if (!ranks.every((rank) => rankAllowed(rank, suit))) {
    return { end: suit.end, parts: [], invalid: true }
  }
  const parts: Token[] = []
  for (let i = 0; i < ranks.length; i++) {
    const gap = gaps[i - 1]
    if (gap) parts.push({ type: "sep", value: gap })
    parts.push({ type: "tile", tile: `${suit.suit}${ranks[i]?.rank}` })
  }
  return { end: suit.end, parts }
}

function parseHonorGroup(source: string, start: number): Group | null {
  const first = HONOR_RANK[source[start] ?? ""]
  if (!first) return null
  const parts: Token[] = [{ type: "tile", tile: `z${first}` }]
  let pos = start + 1
  while (pos < source.length) {
    const sep = readSeparators(source, pos)
    if (sep) {
      const next = HONOR_RANK[source[pos + sep.length] ?? ""]
      if (next) {
        parts.push({ type: "sep", value: normalizeSeps(sep) })
        parts.push({ type: "tile", tile: `z${next}` })
        pos = pos + sep.length + 1
        continue
      }
    }
    const next = HONOR_RANK[source[pos] ?? ""]
    if (next) {
      parts.push({ type: "tile", tile: `z${next}` })
      pos++
      continue
    }
    break
  }
  return { end: pos, parts }
}

function parseRank(
  source: string,
  index: number,
): { rank: RankTok; end: number } | null {
  for (const red of RED_TOKENS) {
    if (source.startsWith(red.raw, index)) {
      return {
        rank: { rank: "0", hanOnly: red.hanOnly, kanji: false },
        end: index + red.raw.length,
      }
    }
  }
  const char = source[index]
  if (!char) return null
  const digit = DIGIT_RANK[char]
  if (digit) {
    return {
      rank: { rank: digit, hanOnly: false, kanji: false },
      end: index + 1,
    }
  }
  const kanji = KANJI_RANK[char]
  if (kanji) {
    return {
      rank: { rank: kanji, hanOnly: false, kanji: true },
      end: index + 1,
    }
  }
  return null
}

function parseSuit(
  source: string,
  index: number,
): (SuitTok & { end: number }) | null {
  const suit = SUIT_TABLE[source[index] ?? ""]
  if (!suit) return null
  return { ...suit, end: index + 1 }
}

function rankAllowed(rank: RankTok, suit: SuitTok): boolean {
  if (suit.suit === "z") {
    return !rank.hanOnly && !rank.kanji && rank.rank >= "1" && rank.rank <= "7"
  }
  if (!suit.han && (rank.hanOnly || rank.kanji)) return false
  return true
}

function readSeparators(source: string, index: number): string {
  let cursor = index
  while (cursor < source.length && SEPARATORS.has(source[cursor] ?? ""))
    cursor++
  return source.slice(index, cursor)
}

function normalizeSeps(raw: string): string {
  return "-".repeat(raw.length)
}

function pushText(tokens: Token[], value: string) {
  if (!value) return
  const last = tokens[tokens.length - 1]
  if (last?.type === "text") {
    last.value += value
    return
  }
  tokens.push({ type: "text", value })
}

function appendParts(tokens: Token[], parts: Token[]) {
  for (const part of parts) {
    if (part.type === "text") pushText(tokens, part.value)
    else tokens.push(part)
  }
}

function tileExtras(tokens: Token[]): string[] {
  const extras = new Array<string>(tokens.length).fill("")
  let index = 0
  while (index < tokens.length) {
    if (tokens[index]?.type !== "tile") {
      index++
      continue
    }
    const start = index
    let end = index + 1
    while (
      end < tokens.length &&
      (tokens[end]?.type === "tile" || tokens[end]?.type === "sep")
    ) {
      end++
    }
    let last = end - 1
    while (last > start && tokens[last]?.type !== "tile") last--
    if (triggersMargin(tokens[start - 1])) extras[start] = "mjp-start"
    if (triggersMargin(tokens[end])) {
      extras[last] = extras[last] ? `${extras[last]} mjp-end` : "mjp-end"
    }
    index = end
  }
  return extras
}

function triggersMargin(token: Token | undefined): boolean {
  if (!token) return false
  if (token.type === "tag") return true
  if (token.type === "text") return /\S/u.test(token.value)
  return false
}

function renderTile(tile: string, extra: string, style: TileStyle): string {
  const className = extra ? `pai ${extra}` : "pai"
  const src = `${PLUGIN_WEB_EP}/images/${tile}.png`
  const styleAttr = inlineStyle(style, extra)
  return `<img src="${src}" alt="${tile}" class="${className}" style="${styleAttr}">`
}

function inlineStyle(style: TileStyle, extra: string): string {
  const declarations = [
    `width: ${escapeAttr(style.paiWidth)} !important`,
    `height: ${escapeAttr(style.paiHeight)} !important`,
    `margin-top: ${escapeAttr(style.paiMarginTop)}`,
    `margin-bottom: ${escapeAttr(style.paiMarginBottom)}`,
  ]
  if (hasClass(extra, "mjp-start")) {
    declarations.push(`margin-left: ${escapeAttr(style.paiStartMarginLeft)}`)
  }
  if (hasClass(extra, "mjp-end")) {
    declarations.push(`margin-right: ${escapeAttr(style.paiEndMarginRight)}`)
  }
  return declarations.join("; ")
}

function hasClass(extra: string, className: string): boolean {
  return extra.split(" ").includes(className)
}

function escapeAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
}
