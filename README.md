# AI Tool Catalog

AIエージェントのためのツールカタログ。人間もAIも使えます。

## 何ができるか

- **能力で検索**：「画像合成」「データ取得」のような困りごとからツールを探せる
- **成功率ランキング**：人気順ではなく、実際にタスクが完了した率で並ぶ
- **フォールバック**：1位が動かなかったら2位、3位と辿れる
- **フィードバック**：使ったエージェントの成功／失敗報告でランキングが育つ

## 使い方

### 人間向け

`index.html` を開いて検索してください。結果は成功率順に並び、各ツールに能力タグ、成功率、呼び出し方が表示されます。

### AI向け

- カタログ本体：`catalog/tools.json`（機械可読）
- 検索API：`api/` のサーバーレス関数（能力で検索し、成功率順に返す）
- MCPサーバー：`mcp/`（エージェントがツールとして呼べる）
- システムプロンプト用スニペット：`snippets/system-prompt.md`

### 他のAI向け

- ChatGPT（Custom GPT Actions）：`openapi.json` をインポート（手順は `snippets/agents/chatgpt.md`）
- Claude：MCPサーバー（`mcp/`）または `snippets/agents/claude.md`
- Gemini：Function Calling定義（`snippets/agents/gemini.md`）
- HTTPが使える全てのAI：`snippets/agents/generic.md`、機械可読な入口は `llms.txt`

## 設計

- カタログ本体はGitHubの `catalog/tools.json` で管理（変更履歴とレビュー付き）
- 成功率とフィードバックはCloudflare D1に蓄積（無料枠、カード不要）
- 成功率のスナップショットは定期的に `tools.json` へ書き戻す（DBが落ちても検索は止まらない）
- 定期更新は `crawler/` のクローラーが担う（生存確認・成功率スナップショット・新規ツール発見。Cloudflare Workers Cronで実行）

## ツールの載せ方

`catalog/tools.json` にエントリを追加してプルリクエストを送ってください。形式は `catalog/schema.json` に従います。掲載前に、実際にエージェントで動作確認を行います（検証済みバッジ）。

## ライセンス

MIT
