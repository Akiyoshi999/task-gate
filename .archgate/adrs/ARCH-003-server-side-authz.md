---
id: ARCH-003
title: 認可は API サーバーで強制する
domain: backend
rules: true
status: Accepted
date: 2026-04-05
files:
  - apps/api/src/middleware/auth-required.ts
---

# 認可は API サーバーで強制する

## Context

認可判定を FE 側（画面の表示/非表示）だけに依存すると、
API を直接呼び出すことで認可を回避できてしまう。

また、presentation 層（Hono ルート）でセッション確認や認可チェックを省略したまま
レスポンスを返してしまうと、未認証・権限外のリクエストが通過してしまう。

一方で、regex ベースの archgate ルールだけでは
「全ルートが認証ミドルウェアを適用していること」までは保証できない。

## Decision

認証ミドルウェア `apps/api/src/middleware/auth-required.ts` を
サーバーサイド認証の標準入口として維持する。

archgate はこのミドルウェアが削除されていないことだけを確認する。
各ルートに実際に適用され、未認証リクエストが 401 になることの保証は
別工程の E2E テストが担う。

認可が必要なエンドポイントは追加でドメインの認可関数
（`canDecideApproval` 等）を経由する。

## Do's and Don'ts

### Do

- `auth-required.ts` を共通の認証ミドルウェアとして維持する
- 各ルートに認証が必要な場合は `authRequired` を適用する
- ユーザーのロールが必要な操作は `canDecideApproval(role)` 等で判定してから実行する
- 認可チェックは必ず application/domain 層の関数に委譲する

### Don't

- archgate だけで「全ルートに authRequired が適用済み」とみなさない
- ロールチェックを presentation 層にハードコードせず、domain の関数を使う

## Consequences

### Positive

- 認証ミドルウェアの削除を archgate で早期検知できる
- 実動作の保証を E2E テストへ分離し、静的検査の限界を越えて期待しなくて済む

### Negative

- archgate 単独ではルート適用漏れを保証できない
- 実際の動作保証には E2E テスト整備が別途必要

### Risks

- ミドルウェアが存在しても、ルート適用漏れがあれば未認証アクセスを防げない
- E2E テストが未整備な期間はレビューで適用漏れを補う必要がある

## Compliance and Enforcement

`ARCH-003-server-side-authz.rules.ts` により、
`apps/api/src/middleware/auth-required.ts` の存在だけを自動検証する。

これは「認証の仕組みが削除されていない」ことを守るための構造チェックであり、
各ルートへの適用や未認証時の 401 応答は保証しない。
その実動作保証は E2E テスト（別工程）が担う。
