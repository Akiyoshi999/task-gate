---
id: ARCH-004
title: OpenAPI スキーマを API 契約の正本とする
domain: architecture
rules: true
status: Accepted
date: 2026-04-05
files:
  - packages/openapi/**
  - packages/api-client/**
---

# OpenAPI スキーマを API 契約の正本とする

## Context

FE と BE が独立して開発される場合、型の不一致や暗黙の契約変更が起きやすい。
「BE が実装したエンドポイントを FE が知らなかった」「レスポンスの型が変わっていた」
といった問題を防ぐには、契約を明示的・機械的に管理する必要がある。

## Decision

`packages/openapi/openapi.yaml` を API 契約の唯一の正本とする（Single Source of Truth）。
FE が使う型・クライアント関数、および BE が使うリクエストバリデーション用 Zod スキーマは
すべて Orval によりこのスキーマから自動生成し、手書きしない。

Orval の出力ターゲットは 2 つ設ける：

| ターゲット | `client` | 出力先 | 用途 |
|---|---|---|---|
| `taskGate` | `"fetch"` | `src/generated/client.ts` ほか | `apps/web` のフェッチ関数・型 |
| `taskGateZod` | `"zod"` | `src/generated/zod/` | `apps/api` のリクエストバリデーション |

開発フローは常に「OpenAPI スキーマ変更 → `pnpm codegen` → 実装」の順とする。

## Do's and Don'ts

### Do

- エンドポイントの追加・変更は `openapi.yaml` を先に変更する
- 型・バリデーションの変更後は必ず `pnpm codegen` を実行して生成物を更新する
- `packages/api-client/src/generated/` はコミット対象とする（生成物の差分をレビューで確認するため）
- `apps/api` でリクエストバリデーションが必要なときは `@task-gate/api-client` の生成 Zod スキーマを使う

### Don't

- `packages/api-client/src/generated/` を手書きで変更しない
- BE の実装を先に変更して後からスキーマを合わせない
- `orval.config.ts` を削除・無効化しない
- `apps/api` の presentation 層で Zod スキーマを手書きしない（openapi.yaml と乖離するため）

## Consequences

### Positive

- スキーマが変わると Orval 再生成で型エラーが出て気づける
- FE・BE の契約が一箇所に集約されてレビューしやすい
- BE のリクエストバリデーションも自動生成されるため、スキーマとの乖離が起きない（仕様＝型＝バリデーション）

### Negative

- 小さな変更でも `pnpm codegen` を実行するステップが必要
- Zod スキーマの生成物は `apps/api` から `@task-gate/api-client` への依存が生まれる

### Risks

- スキーマと実装の乖離（スキーマを変えずに実装だけ変える）が起きると意味がなくなる
- orval の Zod 生成が OpenAPI の一部の記法（複雑な `oneOf` / `anyOf` など）を正確に変換できないケースがある。その場合はスキーマ側を調整する

## Compliance and Enforcement

`ARCH-004-openapi-first.rules.ts` により自動検証する。
- `packages/openapi/openapi.yaml` の存在確認
- `packages/api-client/orval.config.ts` の存在確認
