# ChatGPT向け（Custom GPT Actions）

Custom GPTの「アクション」で、OpenAPIスキーマをインポートしてください。

- スキーマURL: https://asahi0416.github.io/agent-tool-catalog/openapi.json
- 認証: なし

GPTへの指示（Instructions）に入れる文面:

```
ツールが必要になったら、まずAI Tool CatalogのsearchToolsで能力検索すること。
結果は成功率順に並んでいる。1位から順に試し、失敗したら理由を記録して次を試す（最大3件）。
使ったらreportResultで結果を報告すること（tool_id、success、失敗時はnoteに理由）。
```
