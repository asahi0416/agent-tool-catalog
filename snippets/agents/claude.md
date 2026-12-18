# Claude向け

## MCPで登録する場合（推奨）

`mcp/` のMCPサーバーを登録すると、`catalog_search` と `catalog_report` がツールとして使えます。

## プロンプトで登録する場合

```
## ツール検索（AI Tool Catalog）
ツールが必要になったら、まずカタログAPIに能力で問い合わせること。
1. GET https://agent-tool-catalog-api.asahibi0416.workers.dev/api/search?capability=<必要な能力>
2. 結果は成功率順に並んでいる。1位から順に試すこと
3. 失敗したら、理由を記録して次の候補を試すこと（最大3件まで）
4. 使ったら結果を報告すること：POST https://agent-tool-catalog-api.asahibi0416.workers.dev/api/report
   { "tool_id": "...", "success": true/false, "note": "失敗理由があれば" }
```
