export type HtmlPart =
  | { type: "text"; value: string }
  | { type: "tag"; value: string }

// WHATWG HTML Living Standard の void elements。互換のため廃止済みの param を含む全14種。
const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
])

/**
 * HTML 文字列を、トップレベルのテキストと要素（子孫ごと）に分ける。
 * 引用符の中の `>` ではタグを切らない。ネストした中身はタグ側に残し、変換対象にしない。
 */
export function splitHtml(input: string): HtmlPart[] {
  const parts: HtmlPart[] = []
  let index = 0
  let textStart = 0

  const flushText = (end: number) => {
    if (end <= textStart) return
    parts.push({ type: "text", value: input.slice(textStart, end) })
  }

  while (index < input.length) {
    if (input[index] !== "<" || !isTagStart(input, index)) {
      index++
      continue
    }
    const end = consumeTopLevel(input, index)
    if (end <= index) {
      index++
      continue
    }
    flushText(index)
    parts.push({ type: "tag", value: input.slice(index, end) })
    index = end
    textStart = index
  }

  flushText(input.length)
  return parts
}

function isTagStart(source: string, index: number): boolean {
  if (source[index] !== "<") return false
  const next = source[index + 1]
  if (next === "!" || next === "?") return true
  if (next === "/") return isNameStart(source[index + 2])
  return isNameStart(next)
}

function isNameStart(char: string | undefined): boolean {
  return char !== undefined && /[A-Za-z]/.test(char)
}

function consumeTopLevel(source: string, index: number): number {
  const special = readSpecial(source, index)
  if (special !== null) return special

  const openEnd = readTagClose(source, index)
  if (openEnd === -1) return -1
  const tag = parseTag(source, index, openEnd)
  if (!tag) return -1
  if (tag.closing || tag.selfClosing || VOID_TAGS.has(tag.name)) return openEnd

  const stack = [tag.name]
  let pos = openEnd
  while (pos < source.length && stack.length > 0) {
    const next = source.indexOf("<", pos)
    if (next === -1) return source.length
    if (!isTagStart(source, next)) {
      pos = next + 1
      continue
    }
    const innerSpecial = readSpecial(source, next)
    if (innerSpecial !== null) {
      if (innerSpecial === -1) return source.length
      pos = innerSpecial
      continue
    }
    const innerEnd = readTagClose(source, next)
    if (innerEnd === -1) return source.length
    const inner = parseTag(source, next, innerEnd)
    if (!inner) {
      pos = next + 1
      continue
    }
    if (inner.closing) {
      const at = stack.lastIndexOf(inner.name)
      if (at !== -1) stack.length = at
      pos = innerEnd
      continue
    }
    if (!inner.selfClosing && !VOID_TAGS.has(inner.name)) stack.push(inner.name)
    pos = innerEnd
  }
  return pos
}

/** コメント、CDATA、宣言。タグでなければ null。閉じが見つからなければ -1。 */
function readSpecial(source: string, index: number): number | null {
  if (source.startsWith("<!--", index)) {
    const end = source.indexOf("-->", index + 4)
    return end === -1 ? source.length : end + 3
  }
  if (source.startsWith("<![CDATA[", index)) {
    const end = source.indexOf("]]>", index + 9)
    return end === -1 ? source.length : end + 3
  }
  if (source.startsWith("<?", index) || source.startsWith("<!", index)) {
    return readTagClose(source, index)
  }
  return null
}

function readTagClose(source: string, index: number): number {
  let quote: string | null = null
  for (let cursor = index + 1; cursor < source.length; cursor++) {
    const char = source[cursor]
    if (quote) {
      if (char === quote) quote = null
      continue
    }
    if (char === '"' || char === "'") {
      quote = char
      continue
    }
    if (char === ">") return cursor + 1
  }
  return -1
}

function parseTag(
  source: string,
  index: number,
  tagEnd: number,
): { name: string; closing: boolean; selfClosing: boolean } | null {
  let cursor = index + 1
  let closing = false
  if (source[cursor] === "/") {
    closing = true
    cursor++
  }
  if (!isNameStart(source[cursor])) return null
  const nameStart = cursor
  cursor++
  while (cursor < tagEnd && /[A-Za-z0-9:-]/.test(source[cursor] ?? "")) {
    cursor++
  }
  return {
    name: source.slice(nameStart, cursor).toLowerCase(),
    closing,
    selfClosing: isSelfClosing(source, tagEnd),
  }
}

function isSelfClosing(source: string, tagEnd: number): boolean {
  let index = tagEnd - 2
  while (index > 0 && /\s/u.test(source[index] ?? "")) index--
  return source[index] === "/"
}
