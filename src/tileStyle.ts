import { readFileSync } from "node:fs"
import { join } from "node:path"

/**
 * 牌画像のサイズと余白。わんコメの defaultState として保存され、
 * プラグインフォルダの state.json からコメントごとに読み直す。
 *
 * filterComment には store が渡らないため、init で受け取った
 * ElectronStore を保持する。保存ファイルがあればそれを優先して読むので、
 * store がメモリにキャッシュしていても、JSON を保存した次のコメントから
 * インライン style に反映される。
 */
export const TILE_STYLE_DEFAULTS = {
  paiWidth: "auto",
  paiHeight: "36px",
  paiMarginTop: "2px",
  paiMarginBottom: "2px",
  paiStartMarginLeft: "4px",
  paiEndMarginRight: "4px",
} as const

export type TileStyleKey = keyof typeof TILE_STYLE_DEFAULTS
export type TileStyle = { [Key in TileStyleKey]: string }

export type TileStyleSource = {
  read(key: string): unknown
  path: string | undefined
  dir: string | undefined
}

const CSS_KEYWORDS = new Set([
  "auto",
  "inherit",
  "initial",
  "unset",
  "fit-content",
  "max-content",
  "min-content",
])

const LENGTH_UNITS = new Set([
  "px",
  "em",
  "rem",
  "%",
  "vh",
  "vw",
  "vmin",
  "vmax",
  "pt",
  "pc",
  "in",
  "cm",
  "mm",
  "ex",
  "ch",
])

const MAX_INPUT_LENGTH = 100
const MAX_VALUE_LENGTH = 32

let styleSource: TileStyleSource | undefined

export function bindTileStyleSource(source: TileStyleSource): void {
  styleSource = source
}

export function clearTileStyleSource(): void {
  styleSource = undefined
}

export function currentTileStyle(): TileStyle {
  try {
    return tileStyleFromRecord(loadStyleRecord())
  } catch {
    return tileStyleFromRecord(undefined)
  }
}

export function tileStyleFromRecord(record: unknown): TileStyle {
  const source = isRecord(record) ? record : undefined
  return {
    paiWidth: cssLength(
      valueAt(source, "paiWidth"),
      TILE_STYLE_DEFAULTS.paiWidth,
    ),
    paiHeight: cssLength(
      valueAt(source, "paiHeight"),
      TILE_STYLE_DEFAULTS.paiHeight,
    ),
    paiMarginTop: cssLength(
      valueAt(source, "paiMarginTop"),
      TILE_STYLE_DEFAULTS.paiMarginTop,
    ),
    paiMarginBottom: cssLength(
      valueAt(source, "paiMarginBottom"),
      TILE_STYLE_DEFAULTS.paiMarginBottom,
    ),
    paiStartMarginLeft: cssLength(
      valueAt(source, "paiStartMarginLeft"),
      TILE_STYLE_DEFAULTS.paiStartMarginLeft,
    ),
    paiEndMarginRight: cssLength(
      valueAt(source, "paiEndMarginRight"),
      TILE_STYLE_DEFAULTS.paiEndMarginRight,
    ),
  }
}

function loadStyleRecord(): unknown {
  const source = styleSource
  if (!source) return undefined
  try {
    const persisted = readPersistedState(source)
    if (persisted !== undefined) return persisted
  } catch {
    // 保存ファイルが読めないときは store.get に戻る。
  }
  return recordFromStore(source)
}

function recordFromStore(
  source: TileStyleSource,
): Record<string, unknown> | undefined {
  try {
    const record: Record<string, unknown> = {}
    for (const key of Object.keys(TILE_STYLE_DEFAULTS)) {
      record[key] = source.read(key)
    }
    return record
  } catch {
    return undefined
  }
}

/**
 * store.path が実在する保存ファイルならそれを使う。
 * まだ無いときだけ、プラグインフォルダの state.json を読む。
 * ファイルが壊れているときは別ファイルへ落ちず、store.get に戻る。
 */
function readPersistedState(source: TileStyleSource): unknown {
  for (const filePath of candidatePaths(source)) {
    const loaded = readJsonFile(filePath)
    if (loaded.status === "missing") continue
    if (loaded.status === "ok") return loaded.value
    return undefined
  }
  return undefined
}

function candidatePaths(source: TileStyleSource): string[] {
  const paths: string[] = []
  if (source.path) paths.push(source.path)
  if (!source.dir) return paths
  const stateJson = join(source.dir, "state.json")
  if (!paths.includes(stateJson)) paths.push(stateJson)
  return paths
}

type JsonRead =
  | { status: "missing" }
  | { status: "invalid" }
  | { status: "ok"; value: Record<string, unknown> }

function readJsonFile(filePath: string): JsonRead {
  let buffer: Buffer
  try {
    buffer = readFileSync(filePath)
  } catch (error) {
    if (isEnoent(error)) return { status: "missing" }
    return { status: "invalid" }
  }
  try {
    const parsed: unknown = JSON.parse(decodeStateText(buffer))
    if (!isRecord(parsed)) return { status: "invalid" }
    return { status: "ok", value: parsed }
  } catch {
    return { status: "invalid" }
  }
}

function decodeStateText(buffer: Buffer): string {
  const utf16 = buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xfe
  const text = utf16 ? buffer.toString("utf16le") : buffer.toString("utf8")
  return text.replace(/^\uFEFF/u, "")
}

function isEnoent(error: unknown): boolean {
  if (!(error instanceof Error)) return false
  const code = (error as NodeJS.ErrnoException).code
  return code === "ENOENT"
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function valueAt(
  source: Record<string, unknown> | undefined,
  key: TileStyleKey,
): unknown {
  if (!source) return undefined
  return source[key]
}

function cssLength(value: unknown, fallback: string): string {
  return normalizeCssValue(value) ?? fallback
}

/**
 * style 属性から抜け出せる文字は拒否し、初期値に戻す。
 * 受け付けるのは長さ、auto、および少数のキーワードだけ。
 * 旧 CSS から貼られた末尾の !important は値としては捨てる。
 */
function normalizeCssValue(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > MAX_INPUT_LENGTH) {
    return undefined
  }
  const collapsed = value.trim().toLowerCase().replace(/\s+/gu, " ")
  if (!collapsed) return undefined
  const withoutImportant = collapsed.replace(/ !important$/u, "")
  const spaced = /^(-?(?:\d+|\d*\.\d+)) ([a-z%]+)$/u.exec(withoutImportant)
  const number = spaced?.[1]
  const unit = spaced?.[2]
  const candidate =
    number !== undefined && unit !== undefined
      ? `${number}${unit}`
      : withoutImportant
  if (candidate.length > MAX_VALUE_LENGTH || !isSafeCssValue(candidate)) {
    return undefined
  }
  return candidate
}

function isSafeCssValue(value: string): boolean {
  if (!/^[0-9a-z.+%-]+$/u.test(value)) return false
  if (CSS_KEYWORDS.has(value)) return true
  if (value === "0") return true
  const match = /^(-?(?:\d+|\d*\.\d+))([a-z%]+)$/u.exec(value)
  const unit = match?.[2]
  return unit !== undefined && LENGTH_UNITS.has(unit)
}
