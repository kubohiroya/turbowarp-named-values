# 公開変数の読み取り

[公開指定 #452](https://github.com/kubohiroya/turbowarp-plus-packages/issues/452) と [読み取り #453](https://github.com/kubohiroya/turbowarp-plus-packages/issues/453) の開発用APIです。Named Values の登録後にホストから使います。

```js
import {PUBLIC_VARIABLES, setVariablePublic} from '@kubohiroya/turbowarp-named-values/bundle-module'

const runtime = vm.runtime
const port = runtime[PUBLIC_VARIABLES]
setVariablePublic(runtime, original.id, hpId, true)
const menu = port.list(caller.id, original.id)
const result = port.read(caller.id, clone.id, hpId)
setVariablePublic(runtime, original.id, hpId, false)
```

- 初期状態では非公開です。スプライト専用の通常変数だけを原本で指定します。ステージ・クラウド・リスト・スコープ変数は対象外です。作品中のブロックには公開指定を変更する操作を提供しません。
- 公開指定は原本の `extensionStorage.kubohiroyanamedvalues.publicVariables` に変数IDと `access: 'read'` を保存します。実行中のターゲットIDは保存しません。Named Values のブロックを置かない作品では、保存時に Extension Loader で拡張の保存データを保持してください。
- `read` は生存する個体の値を複製して返します。呼出元は実行スレッドから渡します。未指定・撤回・変数欠落時は `PRIVATE`、対象が消滅した場合は `NO_TARGET` です。失敗時に同名変数を検索しません。
- `onChange` はプロジェクト更新等を通知します。登録時に返された関数で解除してください。公開指定の変更はホストの `emitProjectChanged` で通知します。
- この指定は Plus 拡張の参照範囲です。Scratch 標準の参照や保存ファイルの中身には影響しません。秘密情報には使用しないでください。

公開設定の編集画面と、変数IDが変わる複製・取り込み時の引き継ぎは未対応です。切り戻しでは参照側の接続を解除し、作品と保存済みの指定を保持します。
