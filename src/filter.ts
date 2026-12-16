import convertMahjongTiles from "./logics/convertMahjongTiles"

import type { Comment } from "@onecomme.com/onesdk/types/Comment"

export default async function filter(comment: Comment): Promise<Comment> {
  comment.data.comment = convertMahjongTiles(comment.data.comment)
  return comment
}
