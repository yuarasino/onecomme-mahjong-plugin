# onecomme-mahjong-plugin

![onecomme-mahjong-plugin](./docs/onecomme-mahjong-plugin.png)

## Description

コメント中の麻雀牌をイラストに置き換えるわんコメプラグイン

兼、わんコメプラグインのプロジェクトサンプル

変換ルールは [docs/convert-rule.md](./docs/convert-rule.md) にまとめています。

## Requirement

| Application | Version                               |
| ----------- | ------------------------------------- |
| Node.js     | v26.15.1 (mise.toml)                  |
| pnpm        | v12.29.0 (mise.toml / packageManager) |
| わんコメ    | v9.0+ (v9.1で動作確認)                |

## Development

| Tool       | Purpose   |
| ---------- | --------- |
| vite       | build     |
| biome      | lint, fmt |
| vitest     | test      |
| gh-actions | ci, cd    |

## License

[MIT](./LICENSE.md)

牌の画像はこちらのサイトのものを使用しています。  
https://majandofu.com/mahjong-images
