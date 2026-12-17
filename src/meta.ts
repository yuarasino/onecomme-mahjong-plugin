// dist/plugin.js に package.json 全体を埋め込まないため、プラグインのメタデータはここに直書きする。
// package.json の name と version はリリースの zip 名とタグ用。
// PLUGIN_NAME と PLUGIN_VERSION はそれらと重複する。

export const PLUGIN_NAME = "onecomme-mahjong-plugin"
export const PLUGIN_NAME_JA = "わんコメ麻雀プラグイン"
export const PLUGIN_UID = `net.yuarasino.${PLUGIN_NAME}`
export const PLUGIN_VERSION = "1.2.0"
export const PLUGIN_AUTHOR_JA = "新篠ゆう"
export const PLUGIN_WEB_EP = `http://localhost:11180/plugins/${PLUGIN_UID}`
export const PLUGIN_CSS_URL = `${PLUGIN_WEB_EP}/${PLUGIN_NAME}.css`

export const BOOTH_URL = "https://yuarasino.booth.pm/items/6188675"
export const GITHUB_URL = "https://github.com/yuarasino/onecomme-mahjong-plugin"
export const X_URL = "https://x.com/yuarasino"
