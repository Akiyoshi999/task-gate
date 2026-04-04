# 実装作業メモ (WIP)

最終更新: 2026-04-04

## 完了済み

### packages/db ✅ (commit: 21af8a1)
- `src/schema/auth.ts` — Better Auth 用テーブル (user / session / account / verification)
- `src/schema/tasks.ts` — tasks テーブル
- `src/schema/approval-requests.ts` — approval_requests テーブル
- `src/connection.ts` — `createDb(url)` で DB 接続生成
- `src/index.ts` — 外部 re-export
- `src/seed.ts` — alice(member) / bob(approver) / carol(admin) + サンプルタスク
- `drizzle.config.ts` — generate / migrate 設定
- `package.json` / `tsconfig.json`

### apps/api — 骨格 ✅ (commit: babd7f9)
- `src/auth.ts` — Better Auth + Drizzle adapter
- `src/domain/user.ts` — UserRole / canDecideApproval / canCreateTask
- `src/domain/task.ts` — TaskStatus / 状態遷移 canTransition / バリデーション
- `src/domain/approval.ts` — ApprovalStatus / isPending
- `src/infrastructure/task-repository.ts` — tasks CRUD
- `src/infrastructure/approval-repository.ts` — approval_requests CRUD + decide
- `src/application/task-service.ts` — listTasks / createTask ユースケース
- `src/application/approval-service.ts` — requestApproval / decideApproval ユースケース
- `src/presentation/health.ts` — GET /health
- `package.json` / `tsconfig.json`

### apps/api — Vitest 追加 ✅ (commit: b3a3fc4)
- `package.json` に `vitest: 3.1.1` 追加、`test` スクリプトを `vitest run` に変更

---

## 中断箇所 (ここから再開)

### 次の作業: apps/api の TDD 実装 (残り)

**進め方: t-wada 式 TDD (単体テストの考え方/使い方 準拠)**
- 古典学派: DB 依存は フェイクリポジトリ（インメモリ）を注入、モックフレームワーク不使用
- テスト対象は「観察可能な振る舞い」のみ
- Red → Green → Refactor の順

#### Step 1: domain 層テスト (Red → Green)
作成先: `apps/api/src/domain/__tests__/`

```
task.test.ts      — validateTaskTitle / validateTaskDescription / canTransition
user.test.ts      — canDecideApproval / canCreateTask / parseUserRole
approval.test.ts  — isPending
```

#### Step 2: application 層テスト (Red → Green)
作成先: `apps/api/src/application/__tests__/`

```
task-service.test.ts      — createTask のバリデーション失敗 / 成功
approval-service.test.ts  — requestApproval / decideApproval のロールチェック / 二重決定防止
```

フェイクリポジトリ (Map でインメモリ管理) を `tests/fakes/` に置く。

#### Step 3: presentation 層の実装 (テスト後に実装)
まだ未作成のファイル:
- `src/presentation/tasks.ts` — GET /tasks, POST /tasks
- `src/presentation/approvals.ts` — POST /approvals, POST /approvals/:id/decision

#### Step 4: エントリポイント
- `src/index.ts` — Hono サーバー起動、ルートを束ねる

---

## 未着手

### apps/web
- Next.js App Router 最小構成
- トップページ / サインイン / タスク一覧
- `@task-gate/api-client` 経由の API 呼び出し

### Orval コード生成
- `pnpm install` 後に `pnpm codegen`
- 生成先: `packages/api-client/src/generated/`

### docs テンプレート
- `docs/spec-template.md`
- `docs/adr/0001-template.md`
- `docs/api-change-checklist.md`
- `docs/pr-review-checklist.md`

### Playwright E2E
- `tests/e2e/` にログイン / タスク作成 / 承認依頼 / 承認・却下 / 権限外操作拒否

### 品質ゲート確認
```bash
docker compose up -d
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm codegen
pnpm check
pnpm build
```

---

## アーキテクチャメモ

```
HTTP リクエスト
    ↓
presentation (Hono ルート) — HTTP 入出力のみ
    ↓
application (Service)      — ユースケース
    ↓ domain (純粋関数)    — 業務ルール・状態遷移・認可判定
infrastructure (Repository)— Drizzle + PostgreSQL
```

依存の向きは常に内側へ（domain は何も import しない）。

## 設計方針メモ
- ドメインルールは `apps/api` に閉じ込め、外に漏らさない
- FE からの API 呼び出しは Orval 生成クライアント経由に統一
- 認可は必ず API 側で実施
- Better Auth は `apps/api` (Hono) 側に配置
- バージョンは固定（`@types/node` のみ `latest`）
