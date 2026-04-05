---
id: ARCH-003
title: 認可は API サーバーで強制する
domain: backend
rules: true
status: Accepted
date: 2026-04-05
files:
  - apps/api/src/presentation/**/*.ts
---

# 認可は API サーバーで強制する

## Context

認可判定を FE 側（画面の表示/非表示）だけに依存すると、
API を直接呼び出すことで認可を回避できてしまう。

また、presentation 層（Hono ルート）でセッション確認や認可チェックを省略したまま
レスポンスを返してしまうと、未認証・権限外のリクエストが通過してしまう。

## Decision

`apps/api/src/presentation/` 配下のすべてのルートハンドラーは、
`c.json()` でレスポンスを返す前に必ずセッション確認（`getSession`）を実施しなければならない。
認可が必要なエンドポイントは追加でドメインの認可関数（`canDecideApproval` 等）を経由する。

## Do's and Don'ts

### Do

- ルートの先頭で `auth.api.getSession()` を呼び、`null` なら 401 を返す
- ユーザーのロールが必要な操作は `canDecideApproval(role)` 等で判定してから実行する
- 認可チェックは必ず application/domain 層の関数に委譲する

### Don't

- セッション確認なしに `c.json(data, 200)` を返さない（/health は例外）
- ロールチェックを presentation 層にハードコードせず、domain の関数を使う

## Consequences

### Positive

- FE の表示制御を回避しても API が正しく拒否する
- 認可漏れをコードレビュー前に自動検出できる

### Negative

- すべてのルートに定型コードが必要になる（ミドルウェア化で軽減可能）

### Risks

- /health のような認証不要エンドポイントを誤って違反扱いしないよう除外が必要

## Compliance and Enforcement

`ARCH-003-server-side-authz.rules.ts` により自動検証する。
`apps/api/src/presentation/` 配下のファイルで `getSession` の呼び出しなしに
`c.json(` が登場するファイルをエラーとして報告する（health.ts は除外）。
