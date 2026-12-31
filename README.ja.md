# TurboWarp-Named-Values

<img src="assets/block-icon.svg" alt="" width="48" height="48">

[English](README.md) | 日本語

定数と、選択肢の集まり（enum）に名前を付けるTurboWarp機能拡張です。変数の値をどの選択肢から選ぶかも宣言できます。

**利用ガイド:** [English](https://kubohiroya.github.io/turbowarp-named-values/) | [日本語](https://kubohiroya.github.io/turbowarp-named-values/ja/)

## 実行できるサンプル

[**TurboWarp Plus Editorでデモを開く**](https://kubohiroya.github.io/turbowarp-plus-editor/editor.html?lang=ja&project_url=https%3A%2F%2Fkubohiroya.github.io%2Fturbowarp-named-values%2Fsamples%2Fchoose-direction.sb3) · [SB3をダウンロード](https://kubohiroya.github.io/turbowarp-named-values/samples/choose-direction.sb3)

緑の旗を押すと、`heading`に`east`、`choices`に`4`、`last choice`に`west`が表示されます。元データは[`samples/README.md`](samples/README.md)に記載しています。

## できること

- [定数](#定数)をエディタのダイアログで1か所に定義し、作品のどこからでも使う
- 文字または定数を区切り文字で分割して、選択肢の集まりを定義する
- 選択肢の値をメニューから選ぶ（スクリプトに同じ文字を何度も書かずに済む）
- 値が選択肢に含まれるかを調べる、個数を数える、番号で取り出す
- 変数の値をどの選択肢から選ぶかを宣言する
- 名前が同じでも混ざらない[シンボル](#シンボル)を、エディタのダイアログで作る
- リストの各項目の形を、[Named Functions](https://github.com/kubohiroya/turbowarp-named-functions)（0.20.0以降）のSchemaで宣言する（TurboWarp Plus Editorのリストの表で使う）
- 配列やオブジェクトを、JSONの文字列にせず、そのままリストや変数に入れる
- TurboWarp Plus Editorの「プロパティ」パネルで、定数の値を変数と並べて見る

## 動作条件と安全上の注意

- カスタム機能拡張を使えるTurboWarp DesktopまたはTurboWarp Web

> [!IMPORTANT]
> この機能拡張は、VMランタイムを通じて作品の定義ブロックを読み取るため、サンドボックスなしで実行する必要があります。
> 信頼できる配布元の機能拡張だけを読み込んでください。

## インストール

1. [`dist/turbowarp-named-values.js`](dist/turbowarp-named-values.js?raw=1)をダウンロードします。
2. TurboWarpで**機能拡張**を開きます。
3. **カスタム機能拡張**からファイルを読み込みます。
4. **サンドボックスなしで実行する**を有効にします。

npmパッケージとして使う場合は、版を固定します。

```bash
pnpm add --save-exact @kubohiroya/turbowarp-named-values@0.4.1
```

## クイックスタート

```text
選択肢 [方向] = [北,東,南,西] を [,] で区切る
(向き) の値は [方向] から選ぶ

緑の旗が押されたとき
[向き] を ([方向：東]) にする
もし <(向き) は [方向] のどれか> なら
```

## 定義の扱い

| 状況 | 動作 |
|---|---|
| 定義ブロックを置く場所 | どこでもよく、スクリプトにつながなくてもかまいません。実行せずに読み取り、作品全体で有効です。 |
| 定義に入れられる値 | 直接書いた文字、`定数`か`名前付き定数`のブロック、[Named Functions](https://github.com/kubohiroya/turbowarp-named-functions)（0.17.0以降）の`関数 [FUNCTION]`ブロックです。関数を入れた名前付き定数は、関数を呼び出すブロックに差し込めます。ほかの値ブロックを入れた定義と、互いを参照し合う名前付き定数は、値を持ちません。 |
| 同じ名前の定義ブロックが2つある | ステージ、スプライトの順に見て、最初に見つかった1つを使います。 |
| 定数・選択肢・その値がなくなった | 値のブロックは空の文字、個数は0、判定は偽になります。 |
| 定義ブロックの名前を変えた | 前の名前を選んだブロックはそのまま残ります。メニューで新しい名前を選び直します。 |
| メニューで選んだ選択肢の値 | 名前と値で保存します。その値を選択肢から消すと、ブロックは空の文字を返します。 |
| 宣言した変数 | 宣言は選択肢を記録するだけで、ほかの値を入れることは止めません。確かめるには`のどれか`を使います。 |
| 宣言したリスト | 1項目のSchemaを記録し、TurboWarp Plus Editorのリストの表で使います。ほかの項目を入れることは止めません。Named Functionsがないと、Schemaは読み取られません。同じリストに宣言が2つあれば、同じスプライトの最初の1つを使います。 |
| 定数と選択肢の値 | 普通の文字です。ほかのブロック、リスト、保存した作品でそのまま使えます。 |

## 配列やオブジェクトの持ち方

リストの項目に配列やオブジェクトを入れる方法は2つあり、リストごとに選べます。

| 持ち方 | 項目 | 向いている場合 |
|---|---|---|
| JSONの文字列で（ブロックを置かないときも同じ） | `{"score":10}` という文字 | ふつうはこちら。文字だけなので、どのブロックでもそのまま使えます |
| 値のまま | オブジェクトや配列そのもの | 項目がとても多いとき。`{` で始まる文字と、オブジェクトを区別したいとき |

```text
[名簿] の項目を [値のまま] 持つ

緑の旗が押されたとき
(JSON [{"name":"A","score":10}] の値) を [名簿] に追加する
```

- 「値のまま」のリストに `{"score":10}` という文字を追加すると、文字として入ります。値を入れるには「JSON [TEXT] の値」を使います。
- 値は、文字が必要なブロック（「と」「=」「が含まれる」など）ではJSONとして扱われます。キーの順番が違うオブジェクトは、等しくなりません。
- 値の中身だけを書き換えることはできません。新しい値に置き換えてください。クローンや別のリストが、同じ値を共有しているためです。
- 「JSON [TEXT] の値」は、JSONとして読めない文字と、桁が大きすぎて正しく保てない整数には、空の文字を返します。
- 持ち方を選ぶブロックは、すでに入っている項目を変えません。
- この機能拡張がない環境で実行すると、値は `[object Object]` という文字として扱われます。

## 定数

1. パレットの「定数を作る」を押し、名前、値、範囲を入れます。
2. 「定数 [CONSTANT]」のメニューで選びます。名前と値は「定数を管理」で変えられ、使っているブロックすべてに反映されます。

ブロックで定義する**名前付き定数**もありますが、関数やほかの定数を入れるなど、上の定数ではできないときだけ使います。名前で参照するので、名前を変えると選び直しが必要で、同じ名前の定義は1つしか使われません。前に作った作品はそのまま動きます。

くわしい使い分けは[定数の使い分け（方針）](docs/ja/symbols.md#定数の使い分け方針)にあります。

## シンボル

シンボルは、自分自身だけを表す値です。イベントの種類や状態の印に使います。文字と違い、別に作ったものは、名前が同じでも等しくなりません。

1. パレットの「シンボルを作る」を押し、名前、用途、範囲を選びます。範囲は、どのスプライトでも使える「すべて」か、「このスプライトのみ」です。
2. 「シンボル [SYMBOL]」のメニューで、定義したステージかスプライトを選び、次にシンボルを選びます。

- 名前を変えても、使っているブロックや保存した値はそのまま使えます。名前の変更と削除は「シンボルを管理」で行います。
- スプライトを複製すると、範囲が「このスプライトのみ」のシンボルは複製側に新しく作られます。「すべて」のシンボルは共有します。
- シンボルと定数が保存されるのは、この拡張機能のブロックがプロジェクトに1つ以上ある間だけです。

保存形式、ほかの拡張機能からの使い方、設計の理由は[シンボルと定義の設計・開発資料](docs/ja/symbols.md)にあります。

## ブロックリファレンス

各ブロックの説明は[英語版のリファレンス](README.md#block-reference)にあります。画面での表示は次のとおりです。

| 日本語の画面 | 英語の画面 |
|---|---|
| `選択肢 [NAME] = [TEXT] を [SEPARATOR] で区切る` | `define choices [NAME] as [TEXT] split by [SEPARATOR]` |
| `[VARIABLE] の値は [CHOICES] から選ぶ` | `value of [VARIABLE] is one of [CHOICES]` |
| `[LIST] の各項目は Schema [SCHEMA] に従う` | `each item of [LIST] follows schema [SCHEMA]` |
| `[LIST] の項目を [STORAGE] 持つ` | `hold the items of [LIST] as [STORAGE]` |
| `[CHOICE]` | `[CHOICE]` |
| `[VALUE] は [CHOICES] のどれか` | `[VALUE] is one of [CHOICES]?` |
| `[CHOICES] の [INDEX] 番目` | `item [INDEX] of [CHOICES]` |
| `[CHOICES] の個数` | `number of choices in [CHOICES]` |
| `JSON [TEXT] の値` | `value of JSON [TEXT]` |
| `定数 [CONSTANT]` | `constant [CONSTANT]` |
| `名前付き定数 [NAME] = [VALUE]` | `define named constant [NAME] as [VALUE]` |
| `名前付き定数 [NAME]` | `named constant [NAME]` |
| `シンボル [SYMBOL]` | `symbol [SYMBOL]` |
| `シンボル [VALUE] の名前` | `name of symbol [VALUE]` |

## 開発

```bash
pnpm install
pnpm run check         # 型、lint、単体テスト、文書、ビルド、配布内容、サンプル
pnpm run test:browser  # ビルドした拡張を実際のVMとヘッドレスブラウザーで確認
```

ソースを変えたら、再生成した`dist/`・`lib-module/`・`samples/*.sb3`も一緒にコミットします。

## ライセンス

[MPL-2.0](LICENSE)
