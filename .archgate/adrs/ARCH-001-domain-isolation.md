---
id: ARCH-001
title: ドメインルールを apps/api に閉じ込める
domain: backend
rules: false
status: Accepted
date: 2026-04-05
---

# ドメインルールを apps/api に閉じ込める

## Context

このプロジェクトはクリーンアーキテクチャに基づき、業務ルール（ドメインロジック）を
フロントエンドに漏らさないことを方針としている。

`apps/api/src/domain/` にはタスクの状態遷移、認可判定、バリデーションなど
「業務的な正しさ」を表す純粋関数群が集まっている。

これらを FE 側が直接 import すると、以下の問題が生じる：
- ビジネスルールが分散し、変更時の影響範囲が予測困難になる
- API 側のバリデーションをスキップするバグが混入しやすくなる
- 「FE は契約（OpenAPI）を通じてだけ BE と通信する」という設計原則が崩れる

## Decision

`apps/web` は `apps/api/src/` を直接 import してはならない。
FE が必要とする型情報はすべて `@task-gate/api-client`（Orval 生成）経由で取得する。

## Do's and Don'ts

### Do

- FE で型が必要なら OpenAPI スキーマを拡充して `pnpm codegen` を再実行する
- 状態遷移の判定は API に POST/PATCH リクエストを送り、結果を受け取る

### Don't

- `import ... from "../../api/src/domain/..."` のような相対パス import を書かない
- `@task-gate/api` のような workspace パッケージを `apps/web` の依存に追加しない

## Consequences

### Positive

- 業務ルールの変更箇所が `apps/api/src/domain` に一元化される
- FE のテストに業務ルールのモックが不要になる

### Negative

- 型の共有に Orval 再生成というステップが必要になる

### Risks

- 開発者が利便性のために直接 import を書いてしまう誘惑がある（oxlint で防ぐ）

## Compliance and Enforcement

`.oxlintrc.json` の `no-restricted-imports` ルールで自動検証する（`apps/web/**` に適用）。
`**/apps/api/**` へのパターンマッチで import を検出し、エラーを報告する。
