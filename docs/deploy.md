# Cloudflareへのデプロイ手順

カタログのAPI（検索・報告）とクローラーをCloudflareにデプロイする手順。無料枠のみで回る（カード不要）。

## 前提

- Cloudflareアカウント（無料）。未作成なら https://dash.cloudflare.com/sign-up で作成する（メールアドレスのみ、カード不要）
- Node.jsが使える環境（wrangler CLI用）。MuseのVMでも実行できる

## 手順

### 1. wranglerを入れてログインする

```bash
npm install -g wrangler
wrangler login
```

ブラウザが開くので、Cloudflareアカウントで許可する。

### 2. D1データベースを作る

```bash
wrangler d1 create agent-tool-catalog
```

出力される `database_id` を控える。

### 3. スキーマを適用する

```bash
wrangler d1 execute agent-tool-catalog --remote --file=api/schema.sql
wrangler d1 execute agent-tool-catalog --remote --file=crawler/schema.sql
```

### 4. wrangler.tomlのdatabase_idを置き換える

`api/wrangler.toml` と `crawler/wrangler.toml` の `REPLACE_WITH_D1_DATABASE_ID` を、手順2のIDに置き換える。

### 5. APIをデプロイする

```bash
cd api
wrangler deploy
```

デプロイ先URL（例: `https://agent-tool-catalog-api.<account>.workers.dev`）を控える。

### 6. クローラーをデプロイする

```bash
cd ../crawler
wrangler deploy
```

Cronトリガー（毎日03:00 UTC = 12:00 JST）が自動で有効になる。任意でGitHubトークンをシークレットに入れると発見クロールのレート制限が緩和される:

```bash
wrangler secret put GITHUB_TOKEN
```

### 7. 動作確認

```bash
curl "https://agent-tool-catalog-api.<account>.workers.dev/api/search?capability=画像合成"
curl -X POST "https://agent-tool-catalog-api.<account>.workers.dev/api/report" \
  -H "Content-Type: application/json" \
  -d '{"tool_id":"dual-camera-composer","success":true}'
```

検索でDual Camera Composerが返り、報告が `{"ok":true}` になれば成功。

### 8. 検索ページとスニペットをAPIに接続する

- `index.html` の報告先を、デプロイしたAPIのURLに合わせる（現在は `/api/report` 相対パス。GitHub Pagesからは同一オリジンでないため、APIの絶対URLに変更する）
- `snippets/system-prompt.md` の `<catalog>` をAPIのURLに置き換える

## 無料枠の目安

- Workers: 10万リクエスト/日
- D1: 読み取り500万行/日、書き込み10万行/日、5GB
- 上限を超えても自動課金されず、エラーになるだけ（毎日00:00 UTCリセット）
- R2は使わない（支払い方法登録が要るため）
