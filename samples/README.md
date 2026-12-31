# サンプルの保守

`choose-direction.sb3`は、エディタで作った定数（`project.json`の`extensionStorage`）から作った選択肢`direction`の値・個数・最後の値を変数に表示します。
期待する結果は`heading = east`、`choices = 4`、`last choice = west`です。

- `manifest.json`: 拡張のID・JS・サンドボックス条件と、サンプルの名前・期待する結果
- `<name>/project.json`、`<name>/backdrop.svg`: 編集する元データ
- `<name>.sb3`: 生成してコミットする配布ファイル（ビルドした拡張JSをそのまま同梱）

元データか拡張JSを変えたら`pnpm run samples:build`を実行し、`pnpm run samples:check`で確認します。
