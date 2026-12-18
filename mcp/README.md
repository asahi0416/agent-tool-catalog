# MCPサーバー

エージェントがカタログ検索をツールとして呼べるようにするMCPサーバーです。

## 提供するツール

- `catalog_search(capability: string)` — 能力で検索し、成功率順に候補を返す。1位が失敗したら2位を試すこと
- `catalog_report(tool_id: string, success: boolean, note?: string)` — 使った結果を報告する。ランキングの精度向上に使われる

## 実装メモ

- カタログ本体は `catalog/tools.json` を読み、成功率はAPI（`api/`）から取得する
- MCPのstdioトランスポートで動かす最小実装から始める
- 実装は今後の作業。設計は `docs/` を参照
