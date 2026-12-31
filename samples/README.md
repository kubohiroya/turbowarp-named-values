# サンプルの保守

`choose-direction.sb3`は、エディタで作った定数（`project.json`の`extensionStorage`）から作った選択肢`direction`の値・個数・最後の値を変数に表示します。
期待する結果は`heading = east`、`choices = 4`、`last choice = west`です。

`save-and-load.sb3`は、状態の保存と復元の例です。スペースキーで点数・持ち物・星（クローン）を増やし、Sキーで保存、Lキーで読み込みます。Cキーで動いている間だけの記録をし、Bキーで戻します。緑の旗では、最高点のほかが最初に戻ります。端末への保存に、公開中の[TurboWarp-Browser-Storage](https://github.com/kubohiroya/turbowarp-browser-storage)を読み込みます。
`manifest.json`の`expected`は、スペースキーを2回押して保存し、50点まで進めたあとの、緑の旗（`start`）、読み込み（`loaded`）、記録に戻す（`checkpoint`、保存と同じ時に記録）のそれぞれの点数・持ち物・最高点・星の数です。

- `manifest.json`: 拡張のID・JS・サンドボックス条件と、サンプルの名前・期待する結果
- `<name>/project.json`、`<name>/backdrop.svg`: 編集する元データ
- `<name>.sb3`: 生成してコミットする配布ファイル（ビルドした拡張JSをそのまま同梱）

元データか拡張JSを変えたら`pnpm run samples:build`を実行し、`pnpm run samples:check`で確認します。
