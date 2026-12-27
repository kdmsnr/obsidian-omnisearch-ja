# Omnisearch JA

[Omnisearch](https://github.com/scambier/obsidian-omnisearch) に日本語の部分一致検索を追加したフォークです。本家の使い方は [README.md](README.md) を参照してください。

## 日本語の検索例

日本語の検索語は、入力した文字がその順に続く箇所に一致します。半角または全角のスペースで区切ると、すべての検索語を含むノートが順序を問わず見つかります。

| 検索語 | 一致する例 | 一致しない例 |
| --- | --- | --- |
| `東京大学` | 東京大学図書館 | 東京工業大学 |
| `東京 大学` | 東京工業大学、大学で学び、東京で働く | 東京駅 |
| `ケーキ` | ショートケーキ | ショートブレッド |

検索結果の順位を決めるときは、`Intl.Segmenter` で日本語を単語に分け、MiniSearch で単語の一致を評価します。単語の途中でも、検索語がそのまま含まれていれば検索結果に残ります。

## 本家の更新を日本語版に取り込む

日本語版は本家と同じプラグイン ID `omnisearch` を使うため、設定やホットキーを引き継げます。Obsidian の更新画面で Omnisearch を更新すると、本家の配布ファイルが日本語版を上書きします。上書きされた場合も、次の手順で日本語版に戻せます。

Git、Ruby、Rake、Node.js、pnpm を用意し、保管庫に Omnisearch をインストールしておきます。未コミットの変更がないことを確認してから、リポジトリのルートで次のコマンドを実行します。

```sh
rake update
```

`rake update` は、`1.33.0` のように数字をピリオドで区切った本家のタグから最新の安定版を選び、現在のブランチにマージします。取得先は Git リモート `upstream` です。未設定の場合は本家の GitHub リポジトリから取得します。

テストとビルドが成功すると、マージをローカルにコミットし、`~/obsidian` に日本語版をインストールします。プッシュは行いません。本家の最新版をすでに取り込んでいる場合も、保管庫にあるファイルが日本語版と異なれば置き換えます。

マージの競合やテスト、ビルドの失敗で処理が止まった場合、保管庫のファイルは変わりません。`git status` で状態を確認し、問題を修正して `rake build` で検証します。修正をコミットしてから `rake install` で保管庫に反映します。

## 保管庫への反映

インストール時には、保管庫の `.obsidian/plugins/omnisearch/` にある `main.js`、`styles.css`、`manifest.json` をリポジトリの `.omnisearch-backups/` に退避し、ビルドした3ファイルで置き換えます。設定ファイル `data.json` はコピーの対象外です。3ファイルがすべて同じなら、退避と再読み込みを省略します。

Obsidian CLI が使える場合は Omnisearch を再読み込みします。使えない場合は Obsidian を再起動してください。プラグイン一覧に `Omnisearch JA` と表示され、インデックスの作成が終わったら検索できます。

| コマンド | 用途 |
| --- | --- |
| `rake build` | 現在のコードをテストし、日本語版を `dist/` にビルドする |
| `rake install` | 本家の更新を取得せず、現在のコードをテスト、ビルドして保管庫に反映する |
| `rake update VAULT="/path/to/vault"` | 本家の更新を取り込み、指定した保管庫に反映する |
| `rake update RELOAD=0` | 本家の更新を取り込んで保管庫に反映し、CLI での再読み込みを省略する |

## Rake を使わずにビルドする場合

```sh
pnpm install --frozen-lockfile
node build-ja.mjs
```

`build-ja.mjs` は本家と同じ `pnpm run build` を実行し、生成した `dist/manifest.json` の表示名だけを `Omnisearch JA` に変更します。`dist/` の3ファイルを保管庫の `.obsidian/plugins/omnisearch/` にコピーし、Obsidian を再起動します。
