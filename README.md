# 日帰りダーツ（daytrip-darts）

出発駅（新宿・駒込）・予算・移動時間・人混み回避レベルなどを決めて「ダーツを投げる」と、日帰りで行ける駅を最大5か所提案する個人用PWA。仕様は `docs/app_specification.md`（SSoT）を参照。

## 使い方（開発）

```bash
npm install
npm run dev      # 開発サーバー
npm test         # テスト（データ整合性・保存・抽選ロジック）
npm run lint
npm run build    # 本番ビルド（PWA）
```

## 大事な注意

- **運賃・所要時間はAIが作った目安**（案0）。画面でも「目安」と表示し、各駅の詳細から乗換案内で確認する。
- データは `src/data/stations.json`（駅）と `src/data/routes.json`（経路の目安）。
- **駅ID（`id`）は一度決めたら変えない。** BAN・行った・ストック・メモは駅IDで保存しているため、変えると記録が迷子になる。駅をデータから消しても記録は残り、マイリストに「データにない駅」と表示される。
- データを差し替えたら `src/data/index.ts` の `DATA_VERSION` を上げる。
- 保存先は端末内（IndexedDB）だけ。クラウド同期・バックアップはない。
