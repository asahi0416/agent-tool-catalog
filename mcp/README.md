# MCPサーバー

エージェントがカタログ検索をツールとして呼べるMCPサーバーです（stdio、依存なし、Node 18+）。

## 提供するツール

- `catalog_search(capability: string)` — 能力で検索し、成功率順に候補を返す。1位が失敗したら2位を試すこと
- `catalog_report(tool_id: string, success: boolean, note?: string)` — 使った結果を報告する。ランキングの精度向上に使われる

## 使い方

```bash
node server.js
```

MCPクライアント（Claude Desktop、Claude Code、Muse、その他MCP対応エージェント）の設定例:

```json
{
  "mcpServers": {
    "agent-tool-catalog": {
      "command": "node",
      "args": ["/path/to/agent-tool-catalog/mcp/server.js"]
    }
  }
}
```

## 実装メモ

- カタログ検索と報告は公開API（https://agent-tool-catalog-api.asahibi0416.workers.dev）を呼ぶ
- JSON-RPC 2.0 over stdio の最小実装。外部依存なし
- 動作確認済み: initialize / tools/list / tools/call（catalog_searchで実データ取得）
