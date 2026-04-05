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
FE が使う型・関数は Orval によりこのスキーマから自動生成し、手書きしない。
開発フローは常に「OpenAPI スキーマ変更 → `pnpm codegen` → 実装」の順とする。

## Do's and Don'ts

### Do

- エンドポイントの追加・変更は `openapi.yaml` を先に変更する
- 型の変更後は必ず `pnpm codegen` を実行して `@task-gate/api-client` を再生成する
- `packages/api-client/src/generated/` はコミット対象とする（生成物の差分をレビューで確認するため）

### Don't

- `packages/api-client/src/generated/` を手書きで変更しない
- BE の実装を先に変更して後からスキーマを合わせない
- `orval.config.ts` を削除・無効化しない

## Consequences

### Positive

- スキーマが変わると Orval 再生成で型エラーが出て気づける
- FE・BE の契約が一箇所に集約されてレビューしやすい

### Negative

- 小さな変更でも `pnpm codegen` を実行するステップが必要

### Risks

- スキーマと実装の乖離（スキーマを変えずに実装だけ変える）が起きると意味がなくなる

## Compliance and Enforcement

`ARCH-004-openapi-first.rules.ts` により自動検証する。
- `packages/openapi/openapi.yaml` の存在確認
- `packages/api-client/orval.config.ts` の存在確認
