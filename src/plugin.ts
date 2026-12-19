import type { OnePlugin } from "@onecomme.com/onesdk/types/Plugin"
import filter from "./filter.ts"
import * as consts from "./meta.ts"

const plugin: OnePlugin = {
  name: consts.PLUGIN_NAME_JA,
  uid: consts.PLUGIN_UID,
  version: consts.PLUGIN_VERSION,
  author: consts.PLUGIN_AUTHOR_JA,
  url: consts.BOOTH_URL,
  permissions: ["filter.comment"],
  defaultState: {},

  async filterComment(comment) {
    return await filter(comment)
  },
}

export default plugin
