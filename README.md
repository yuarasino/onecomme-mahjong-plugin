# onecomme-mahjong-plugin

![onecomme-mahjong-plugin](./docs/onecomme-mahjong-plugin.png)

## Description

コメント中の麻雀牌をイラストに置き換えるわんコメプラグイン

兼、わんコメプラグインのプロジェクトサンプル

## Requirement

| Application | Version                               |
| ----------- | ------------------------------------- |
| Node.js     | v24.24.0 (mise.toml)                  |
| pnpm        | v12.29.0 (mise.toml / packageManager) |
| わんコメ    | v5.2+ (v6.0+で動作確認)               |

## Development

| Tool       | Purpose   |
| ---------- | --------- |
| vite       | build     |
| biome      | lint, fmt |
| vitest     | test      |
| gh-actions | ci, cd    |

## 牌のサイズと余白

わんコメがプラグインフォルダへ保存する `state.json` を、生成する牌画像の inline style に使います。初期値はこれまでの CSS と同じです。

| key                  | 初期値 | 役割                                          |
| -------------------- | ------ | --------------------------------------------- |
| `paiWidth`           | `auto` | すべての牌の幅                                |
| `paiHeight`          | `36px` | すべての牌の高さ                              |
| `paiMarginTop`       | `2px`  | すべての牌の上余白                            |
| `paiMarginBottom`    | `2px`  | すべての牌の下余白                            |
| `paiStartMarginLeft` | `4px`  | 文字などに接する先頭牌（`mjp-start`）の左余白 |
| `paiEndMarginRight`  | `4px`  | 文字などに接する末尾牌（`mjp-end`）の右余白   |

`public/onecomme-mahjong-plugin.css` は OBS の `@import` 用に残しています。`init` の store をコメントごとに `get` し、値はそのまま inline style に書きます。書いていないキーは初期値です。幅と高さはテンプレートより優先されるよう書きます。

## License

[MIT](./LICENSE.md)

牌の画像はこちらのサイトのものを使用しています。  
https://majandofu.com/mahjong-images
