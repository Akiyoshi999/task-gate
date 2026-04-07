# 計画: orval 生成ファイルと NodeNext moduleResolution の互換性修正

## 背景・問題

`apps/api` は `moduleResolution: "NodeNext"`（`packages/config/tsconfig/node.json` 経由）を使用している。
NodeNext は relative import に必ず `.js` 拡張子を要求する。

一方、`packages/api-client` は `moduleResolution: "Bundler"` を使用しており、
orval が生成する `client.ts` および `model/index.ts` には拡張子なしの import/export が含まれる：

```ts
// packages/api-client/src/generated/client.ts（orval生成）
import { ... } from './model';           // ← .js なし
import { customFetch } from '../mutator'; // ← .js なし

// packages/api-client/src/generated/model/index.ts（orval生成）
export * from './approvalRequest';       // ← .js なし（全モデルファイル）
```

現状の `packages/api-client/src/index.ts` は `client.ts` と `zod/index.ts` を両方 re-export している。
`apps/api` が `@task-gate/api-client` を import すると TypeScript は `client.ts` を通じて
`model/index.ts` 配下まで全て読み込み、NodeNext 拡張子チェックで複数エラーが出る。

## 問題の本質（Codex 指摘）

問題は orval の生成品質ではなく **依存境界の設計**。
`apps/api` が必要なのは Zod バリデーションスキーマのみだが、
パッケージルートの `index.ts` が `client.ts`（= FE 用フェッチクライアント）も re-export しているため、
Zod しか使わないにもかかわらず FE 向けコード全体を引き込む構造になっている。

`zod/index.ts` は `import * as zod from 'zod'` のみを使用しており、
相対 import を持たないため NodeNext でエラーにならない。

## 制約

- `tsconfig.json` 系ファイルは hook により保護されており変更不可
- 生成ファイル（`src/generated/`）は直接編集しない（codegen で上書きされる）

## 解決策: サブパスエクスポート（subpath export）で依存境界を切る

### 変更 1: `packages/api-client/package.json` に `exports` フィールドを追加

```json
"exports": {
  ".": "./src/index.ts",
  "./zod": "./src/generated/zod/index.ts"
}
```

これにより:
- `@task-gate/api-client` (ルート) → `index.ts`（FE 向け: client + Zod を両方 export）
- `@task-gate/api-client/zod` → `zod/index.ts` のみ（BE 向け: Zod のみ）

TypeScript NodeNext は `package.json` の `exports` フィールドを参照してサブパスを解決する。
`tsconfig.base.json` の paths は `@task-gate/api-client`（ルート）のみを対象とし、
サブパス `@task-gate/api-client/zod` は path mapping に該当しないため node_modules + exports で解決される。

### 変更 2: `apps/api` の import を `@task-gate/api-client/zod` に変更

`apps/api/src/presentation/tasks.ts`、`apps/api/src/presentation/approvals.ts` の import を変更:

```ts
// 変更前
import { CreateTaskBody } from "@task-gate/api-client";

// 変更後
import { CreateTaskBody } from "@task-gate/api-client/zod";
```

これにより `apps/api` が読む TypeScript ファイルは `zod/index.ts` のみとなり、
`client.ts` および `model/` の拡張子なし import は一切読まれなくなる。

## なぜ `// @ts-nocheck` 案 A を却下するか

- `client.ts` だけに入れても `model/index.ts` で再度 TS2835 が出る（Codex 指摘）
- `model/` 配下の全ファイル（10 ファイル以上）にも同様に挿入する必要がある
- 生成されるたびに対応が必要で、設計上の根本は変わらない

## 実装手順

1. `packages/api-client/package.json` に `exports` フィールドを追加
2. `apps/api/src/presentation/tasks.ts` の import を `@task-gate/api-client/zod` に変更
3. `apps/api/src/presentation/approvals.ts` の import を `@task-gate/api-client/zod` に変更
4. `pnpm --filter @task-gate/api build` で型チェックエラーが消えることを確認
5. `pnpm --filter @task-gate/api test` で全テストが通ることを確認

## 影響範囲

- `packages/api-client/package.json`（exports 追加）
- `apps/api/src/presentation/tasks.ts`（import パス変更）
- `apps/api/src/presentation/approvals.ts`（import パス変更）
- `apps/api/src/presentation/__tests__/`（import パス変更 - フェイクサービス経由のため不要な可能性あり）
- `packages/api-client/src/index.ts`（変更なし）
- tsconfig 系ファイル: **変更なし**

## codex レビュー履歴

- v1: 案 A（`// @ts-nocheck`）→ Codex 指摘: `model/` まで波及する・依存境界の設計が問題
- v2（本版）: サブパスエクスポートで依存境界を修正 → **Codex 承認: 致命的な問題なし**
