import pkg from "../package.json" with { type: "json" }

export const PLUGIN_NAME = pkg.name
export const PLUGIN_NAME_JA = "わんコメ麻雀プラグイン"
export const PLUGIN_UID = `net.yuarasino.${PLUGIN_NAME}`
export const PLUGIN_VERSION = pkg.version
export const PLUGIN_AUTHOR = "yuarasino"
export const PLUGIN_AUTHOR_JA = pkg.author
export const PLUGIN_WEB_EP = `http://localhost:11180/plugins/${PLUGIN_UID}`
export const PLUGIN_API_EP = `http://localhost:11180/api/plugins/${PLUGIN_UID}`
export const PLUGIN_CSS_URL = `${PLUGIN_WEB_EP}/${PLUGIN_NAME}.css`

export const BOOTH_URL = pkg.homepage
export const GITHUB_URL = pkg.repository.url
export const X_URL = "https://x.com/yuarasino"

export const PLUGIN_URL = BOOTH_URL
