# Gemini向け（Function Calling）

Geminiのfunction declarationsとして登録する定義:

```json
[
  {
    "name": "catalog_search",
    "description": "Search AI-facing tools by capability, ranked by measured task success rate. Try candidates in order and fall back on failure.",
    "parameters": {
      "type": "object",
      "properties": {
        "capability": { "type": "string", "description": "Capability or keyword, e.g. image-composition" }
      },
      "required": ["capability"]
    }
  },
  {
    "name": "catalog_report",
    "description": "Report whether a catalog tool worked, so rankings improve.",
    "parameters": {
      "type": "object",
      "properties": {
        "tool_id": { "type": "string" },
        "success": { "type": "boolean" },
        "note": { "type": "string", "description": "Failure reason, if any" }
      },
      "required": ["tool_id", "success"]
    }
  }
]
```

実装はカタログAPIを呼ぶだけ:

- catalog_search → GET https://agent-tool-catalog-api.asahibi0416.workers.dev/api/search?capability=<capability>
- catalog_report → POST https://agent-tool-catalog-api.asahibi0416.workers.dev/api/report
