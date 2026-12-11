# ひまちゃんのしっているにほんご：Workers対応試作品

## 今回の変更
- Cloudflare Workers + Workers Static Assets に対応しました。
- `src/index.js` が画面配信とAPIを担当します。
- 以前のPages Functionsフォルダは含めず、Workers用に一本化しています。
- `wrangler.jsonc` がWorkersの設定です。
- 既存の学習画面、管理画面、Excel/CSV/TSV取込、D1用SQLは維持しています。
- 管理画面と管理APIはCloudflare Accessの認証ヘッダーを確認します。

## GitHubでの配置
既存の `hima-nihongo/website/kotoba-prototype/` の中身を、このZIP内の `kotoba-prototype/` の内容で更新してください。既存サイトのルートに上書きしないでください。

## Cloudflare Workers Builds
- プロジェクト名：`Himajiang-kotoba`（Workers内部名は `himajiang-kotoba`）
- ルートパス：`kotoba-prototype`
- ビルドコマンド：`npm install`
- デプロイコマンド：`npm run deploy`
- プレビューコマンド：空欄

## D1の接続
1. CloudflareでD1データベースを作成します。
2. D1のコンソールで `migrations/0001_create_words.sql` を実行します。
3. Workersの設定でD1をバインドします。バインド名は必ず `DB` にします。
4. D1バインドを追加したら再デプロイします。

## 管理画面の保護
1. Cloudflare Accessで、このWorkersのホスト名に対するアプリケーションを作成します。
2. `/admin.html` と `/api/admin/*` を対象にし、管理者本人だけを許可するポリシーを設定します。
3. 未ログイン状態で `/admin.html` と `/api/admin/words` が拒否されることを確認します。
4. Accessの保護を確認するまでは管理画面を公開運用しないでください。

## 注意
- まずは別Workersプロジェクトで動作確認し、既存サイトに統合しないでください。
- D1未接続時、単語APIと管理画面のデータ操作は利用できません。学習画面は同梱デモ30語にフォールバックします。
- 管理画面の認証はCloudflare Accessを前提としています。認証設定前に管理画面を使わないでください。
- 初期30語は仮データです。正式教材にする前に内容を確認してください。
- Hima醬の画像は仮の🌻表示です。音声・AI機能は含みません。
- Excel読込はSheetJS CDNを使用します。利用できない場合はCSV/TSVまたは貼り付けを利用してください。
