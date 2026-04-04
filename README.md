# TaskGate

TaskGate は、認証認可、契約駆動 API 設計、モノレポ運用、E2E テストをまとめて学ぶための学習用アプリです。

## 技術スタック
- `apps/web`: Next.js + TypeScript
- `apps/api`: Hono + TypeScript
- `packages/openapi`: OpenAPI の正本
- `packages/api-client`: Orval による API クライアント生成
- `packages/db`: Drizzle ORM + PostgreSQL
- `pnpm workspace` + `Turborepo`
- `Biome` + `Oxlint` + `tsgo` + `tsc`
- `Playwright`

## 学習の進め方
1. `docs/spec-template.md` に仕様を書く
2. `packages/openapi/openapi.yaml` に API 契約を追加する
3. `pnpm codegen` で Orval クライアントを再生成する
4. `apps/api` に Hono 実装を追加する
5. `tests/e2e` で業務フローを検証する

この順序にする理由は、AI が生成した実装よりも先に契約を固定し、レビュー対象を明確にするためです。

## セットアップ
1. `.env.example` をコピーして `.env` を作る
2. `docker compose up -d`
3. `pnpm install`
4. `pnpm db:generate`
5. `pnpm db:migrate`
6. `pnpm db:seed`
7. `pnpm codegen`
8. `pnpm dev`

## 主要コマンド
- `pnpm dev`: Web と API を同時起動
- `pnpm build`: 全パッケージのビルド
- `pnpm lint`: Biome と Oxlint を実行
- `pnpm check`: lint + 型検査 + tsgo を実行
- `pnpm codegen`: OpenAPI から API クライアントを再生成
- `pnpm e2e`: Playwright を実行

