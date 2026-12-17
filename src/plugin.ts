import type { OnePlugin } from "@onecomme.com/onesdk/types/Plugin"
import filter from "./filter.ts"
import * as consts from "./meta.ts"
import {
  bindTileStyleSource,
  clearTileStyleSource,
  TILE_STYLE_DEFAULTS,
} from "./tileStyle.ts"

const plugin: OnePlugin = {
  name: consts.PLUGIN_NAME_JA,
  uid: consts.PLUGIN_UID,
  version: consts.PLUGIN_VERSION,
  author: consts.PLUGIN_AUTHOR_JA,
  url: consts.BOOTH_URL,
  permissions: ["filter.comment"],
  defaultState: { ...TILE_STYLE_DEFAULTS },

  init(api) {
    const store = api.store
    bindTileStyleSource({
      read: (key) => store.get(key),
      path: store.path,
      dir: api.dir,
    })
  },

  destroy() {
    clearTileStyleSource()
  },

  async filterComment(comment) {
    return await filter(comment)
  },
}

export default plugin
