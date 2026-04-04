# TaskGate 環境構築計画

## 概要
- 学習の主軸は `AI駆動開発 + 契約駆動 API 設計 + 認証認可 + E2E` とする。
- 構成は `Next.js + Hono + TypeScript + pnpm workspace + Turborepo + OpenAPI First + Orval + Drizzle + PostgreSQL(Docker) + Better Auth + Playwright` を前提にする。
- ドメイン知識は独立共有パッケージにせず、まずは `apps/api` の内部に閉じ込める。

## 実装方針
### 1. モノレポ基盤を固定する
- ルートに `pnpm-workspace.yaml`、`turbo.json`、共有 `tsconfig`、`Biome`、`Oxlint` 設定を置く。
- 初期パッケージ構成は以下にする。
  - `apps/web`: Next.js フロントエンド
  - `apps/api`: Hono API、認証認可、ドメインルール
  - `packages/openapi`: OpenAPI スキーマの正本
  - `packages/api-client`: Orval 生成クライアント
  - `packages/db`: Drizzle スキーマ、マイグレーション、DB 接続
  - `packages/config`: 共通設定
- Turborepo の標準タスクは `dev / build / lint / check / test / e2e / codegen` とする。

### 2. API 契約を共有の中心にする
- API の正本は `packages/openapi` に置き、OpenAPI First で進める。
- `packages/api-client` は Orval で生成し、`apps/web` は原則そのクライアントのみを使って API と通信する。
- フロントとバックエンドで共有するのは業務ルールではなく、外部公開契約に限定する。
- 初期ドメインは `ユーザー / タスク / 承認依頼 / 承認アクション` に絞る。

### 3. ドメインは backend 内に閉じ込める
- `apps/api` の中に、少なくとも以下の責務分離を持たせる。
  - `domain`: エンティティ、値オブジェクト、状態遷移ルール
  - `application`: ユースケース
  - `presentation` または `routes`: Hono の入出力
  - `infrastructure`: DB、外部連携、認証基盤接続
- `TaskTitle`、`TaskStatus`、`ApprovalStatus`、`UserRole` などのドメインプリミティブは `apps/api` 内で管理する。
- FE 側はそれらを直接知らず、OpenAPI の DTO を通じて結果だけを受け取る。
- これにより「業務ルールは BE が守る」「FE は契約を使う」という責務分離を学べる構成にする。

### 4. 認証認可とDBをローカル再現可能にする
- 認証は Better Auth を採用する。
- DB は Docker 上の PostgreSQL を使い、Drizzle でスキーマ管理する。
- 初期認可モデルは RBAC とし、`member / approver / admin` を定義する。
- 認可判定は必ず API 側で実施し、画面制御だけに依存しない。

### 5. AI駆動開発と品質ゲートを最初から入れる
- `docs/` に仕様テンプレート、ADR テンプレート、API 変更チェックリスト、PR レビュー観点を置く。
- 開発順序は `仕様 -> OpenAPI -> Orval 再生成 -> Hono 実装 -> Playwright` に統一する。
- 品質ゲートは `Biome + Oxlint + tsgo + tsc(fallback)` を採用する。
- E2E は Playwright で以下を最初の対象にする。
  - ログイン
  - タスク作成
  - 承認依頼送信
  - 承認/却下
  - 権限外操作の拒否
- CI は `lint -> check -> build -> e2e` の順で構成する。

## 重要ルール
- ドメイン知識は `apps/api` から外へ漏らさない。
- FE からの API 呼び出しは Orval 生成クライアント経由に統一する。
- 共有するのは OpenAPI 契約、DB スキーマ管理ルール、共通設定に限定する。
- 認可は API サーバーで必ず強制する。
- E2E は UI 確認ではなく業務フロー確認を目的に設計する。

## テスト計画
- `pnpm install`、DB 起動、migrate、seed、アプリ同時起動が成功すること
- OpenAPI 変更後の Orval 再生成と型整合が保たれること
- 未認証・権限不足時に API が拒否すること
- タスク作成から承認完了/却下までのフローが E2E で通ること
- `pnpm check` と `pnpm e2e` をローカル/CI の同じ入口で実行できること

## 前提・デフォルト
- `packages/domain` は作らない
- ドメインプリミティブと業務ルールは `apps/api` 内に保持する
- 共有の正本は OpenAPI と設定群に限定する
- 認証は Better Auth、DB は PostgreSQL + Docker、CI は E2E 含むフル品質ゲートとする
