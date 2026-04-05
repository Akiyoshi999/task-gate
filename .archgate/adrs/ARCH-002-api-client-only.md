---
id: ARCH-002
title: FE の API 呼び出しは api-client 経由に統一する
domain: frontend
rules: false
status: Accepted
date: 2026-04-05
---

# FE の API 呼び出しは api-client 経由に統一する

## Context

OpenAPI First の開発フローでは、`packages/openapi/openapi.yaml` が API 契約の正本となる。
Orval はそのスキーマから `@task-gate/api-client` を自動生成する。

FE が `fetch()` を直書きすると、以下の問題が生じる：
- エンドポイント URL のタイポが型でキャッチされない
- レスポンス型が `any` になり、型安全性が失われる
- スキーマ変更時の影響範囲が把握できなくなる

## Decision

`apps/web` における外部 API への HTTP 通信は、すべて `@task-gate/api-client` の
生成関数経由で行う。グローバルの `fetch` および他の HTTP クライアントの直接呼び出しは禁止する。

## Do's and Don'ts

### Do

- `import { listTasks } from "@task-gate/api-client"` のように生成関数を使う
- API のエンドポイントを追加・変更した場合は `pnpm codegen` で再生成する

### Don't

- `fetch("/api/tasks")` のような直書きを書かない
- `axios.get(...)` など別の HTTP クライアントを `apps/web` に追加しない

## Consequences

### Positive

- OpenAPI スキーマと FE の型が常に同期される
- エンドポイント変更時にコンパイルエラーで気づける

### Negative

- `pnpm codegen` を忘れると型が古いままになる可能性がある

### Risks

- Next.js サーバーコンポーネントの `fetch` キャッシュ機能を使いたい場合に制約になる
  （その場合は api-client の mutator 内で Next.js の `fetch` オプションを設定する）

## Compliance and Enforcement

`.oxlintrc.json` の以下のルールで自動検証する（`apps/web/**` に適用）。

- `no-restricted-globals`：グローバルの `fetch` 関数呼び出しを検出してエラーを報告する。
- `no-restricted-imports`：`axios` および `axios/*` の import を検出してエラーを報告する。
