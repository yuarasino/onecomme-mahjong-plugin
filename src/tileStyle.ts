/**
 * 牌画像のサイズと余白。
 *
 * filterComment には store が渡らない。公式の init({ dir, store }, initialData)
 * のうち、プラグイン state は store なので、それを保持してコメントごとに get する。
 * initialData は接続時のコメントや配信情報で、プラグイン state ではない。
 *
 * electron-store 10（conf 14）の get は、呼ぶたびに保存ファイルを読む。
 * state.json を保存すると、次のコメントの get からその内容が style に入る。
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

export type TileStyleStore = {
  get(key: string): unknown
}

const TILE_STYLE_KEYS = Object.keys(TILE_STYLE_DEFAULTS) as TileStyleKey[]

let styleStore: TileStyleStore | undefined

export function bindTileStyleStore(store: TileStyleStore): void {
  styleStore = store
}

export function clearTileStyleStore(): void {
  styleStore = undefined
}

export function currentTileStyle(): TileStyle {
  return tileStyleFromRecord(readStore(styleStore))
}

export function tileStyleFromRecord(record: unknown): TileStyle {
  const source = isRecord(record) ? record : undefined
  return {
    paiWidth: styleText(
      valueAt(source, "paiWidth"),
      TILE_STYLE_DEFAULTS.paiWidth,
    ),
    paiHeight: styleText(
      valueAt(source, "paiHeight"),
      TILE_STYLE_DEFAULTS.paiHeight,
    ),
    paiMarginTop: styleText(
      valueAt(source, "paiMarginTop"),
      TILE_STYLE_DEFAULTS.paiMarginTop,
    ),
    paiMarginBottom: styleText(
      valueAt(source, "paiMarginBottom"),
      TILE_STYLE_DEFAULTS.paiMarginBottom,
    ),
    paiStartMarginLeft: styleText(
      valueAt(source, "paiStartMarginLeft"),
      TILE_STYLE_DEFAULTS.paiStartMarginLeft,
    ),
    paiEndMarginRight: styleText(
      valueAt(source, "paiEndMarginRight"),
      TILE_STYLE_DEFAULTS.paiEndMarginRight,
    ),
  }
}

function readStore(
  store: TileStyleStore | undefined,
): Record<string, unknown> | undefined {
  if (!store) return undefined
  try {
    const record: Record<string, unknown> = {}
    for (const key of TILE_STYLE_KEYS) {
      record[key] = store.get(key)
    }
    return record
  } catch {
    return undefined
  }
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

function styleText(value: unknown, fallback: string): string {
  if (typeof value === "string") return value
  if (value === undefined || value === null) return fallback
  return String(value)
}
