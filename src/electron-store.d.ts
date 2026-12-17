// onesdk の PluginAPI が型だけ electron-store を参照する。
// 実行時の store はわんコメが渡すので、このプラグインは依存に入れない。
declare module "electron-store" {
  export default class Store<
    T extends Record<string, unknown> = Record<string, unknown>,
  > {
    get<Key extends keyof T>(key: Key): T[Key]
    readonly path: string
  }
}
