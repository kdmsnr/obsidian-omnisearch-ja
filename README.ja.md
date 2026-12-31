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

## 日本語版のインストール

Obsidian は本家の Omnisearch（`omnisearch`）と日本語版の Omnisearch JA（`omnisearch-ja`）を別のプラグインとして扱います。本家を更新しても日本語版のファイルは変わりません。

Git、Ruby、Rake、Node.js、pnpm を用意し、リポジトリのルートで次のコマンドを実行します。既定のインストール先は `~/obsidian/.obsidian/plugins/omnisearch-ja/` です。別の保管庫を使う場合は `rake install VAULT="/path/to/vault"` と指定します。

```sh
rake install
```

初回のみ、本家または旧日本語版の `omnisearch/data.json` があれば、設定を日本語版にコピーします。以降はそれぞれの設定を別々に保存します。

1. Obsidian の「設定」→「コミュニティプラグイン」で Omnisearch を無効にし、Omnisearch JA を有効にします。一覧に日本語版が表示されなければ、Obsidian を再起動します。
2. 本家でホットキーを使っていた場合は、「設定」→「ホットキー」で `Omnisearch JA` を検索し、`Vault search` と `In-file search` に割り当てます。
3. インデックスの作成が終わったら検索できます。検索履歴とインデックスはプラグインごとに保存します。

既存の連携で使う `window.omnisearch` と `obsidian://omnisearch` を日本語版でも利用できるように、本家は無効のままにしてください。日本語版専用の URL は `obsidian://omnisearch-ja?query=東京` です。

## 本家の更新を日本語版に取り込む

未コミットの変更がないことを確認してから、リポジトリのルートで次のコマンドを実行します。

```sh
rake update
```

`rake update` は、`1.33.0` のように数字をピリオドで区切った本家のタグから最新の安定版を選び、現在のブランチにマージします。取得先は Git リモート `upstream` です。未設定の場合は本家の GitHub リポジトリから取得します。

テストとビルドが成功すると、マージをローカルにコミットし、`~/obsidian` に日本語版をインストールします。プッシュは行いません。本家の最新版をすでに取り込んでいる場合も、保管庫にあるファイルが日本語版と異なれば置き換えます。

マージの競合やテスト、ビルドの失敗で処理が止まった場合、保管庫のファイルは変わりません。`git status` で状態を確認し、問題を修正して `rake build` で検証します。修正をコミットしてから `rake install` で保管庫に反映します。

## 保管庫への反映

更新時には、保管庫の `.obsidian/plugins/omnisearch-ja/` にある `main.js`、`styles.css`、`manifest.json` をリポジトリの `.omnisearch-backups/` に退避し、ビルドした3ファイルで置き換えます。設定ファイル `data.json` はそのまま残します。3ファイルがすべて同じなら、退避と再読み込みを省略します。

Obsidian CLI が使える場合は Omnisearch JA を再読み込みします。使えない場合は Obsidian を再起動してください。

| コマンド | 用途 |
| --- | --- |
| `rake build` | 現在のコードをテストし、日本語版を `dist/` にビルドする |
| `rake install` | 本家の更新を取得せず、現在のコードをテスト、ビルドして保管庫に反映する |
| `rake update VAULT="/path/to/vault"` | 本家の更新を取り込み、指定した保管庫に反映する |
| `rake update RELOAD=0` | 本家の更新を取り込んで保管庫に反映し、CLI での再読み込みを省略する |

## Rake を使わずにビルドする場合

```sh
pnpm install --frozen-lockfile
pnpm run build
```

ビルド時に、日本語版の ID と表示名を設定した `dist/manifest.json` を生成します。リポジトリのルートにある `manifest.json` は本家の更新を取り込むために使います。保管庫の `.obsidian/plugins/omnisearch-ja/` には `dist/` の3ファイルをコピーし、Obsidian を再起動します。
