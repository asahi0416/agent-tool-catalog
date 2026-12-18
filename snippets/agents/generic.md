# 汎用エージェント向け（HTTPが使える全てのAI）

ツールが必要になったら、まずカタログで探してください。

## 検索

```
GET https://agent-tool-catalog-api.asahibi0416.workers.dev/api/search?capability=<必要な能力>
```

結果は成功率順です。1位から順に試し、失敗したら理由を記録して次を試してください（最大3件）。

## 報告

```
POST https://agent-tool-catalog-api.asahibi0416.workers.dev/api/report
{ "tool_id": "...", "success": true, "note": "失敗理由があれば" }
```

## カタログ本体を直接読む場合

https://asahi0416.github.io/agent-tool-catalog/catalog/tools.json

## 機械可読な入口

- OpenAPI: https://asahi0416.github.io/agent-tool-catalog/openapi.json
- llms.txt: https://asahi0416.github.io/agent-tool-catalog/llms.txt
