---
name: codex-plan-review
description: Claude Code が plan モードで作成した作業計画をユーザーへ提示する前に、Codex でレビューを行うために利用する.
allowed-tools:
  - Bash(codex exec:*)
---

# 実装計画立案時のルール

- ユーザーに計画を提示する前に、`codex` コマンドで計画のレビューを行うこと。具体的な使い方は以下の通り。
- レビュー指示の文章は適宜調整すること。ただし `codex` コマンドは本質的じゃない指摘をしてくるので「瑣末な点へのクソリプするな。致命的な点のみ指摘しろ。」という指示は必ず入れた方がいい。
- `codex` の指摘がなくなるまでアップデート→レビューを繰り返すこと。
- codexのレビューが完了したことをplanに追記すること

```bash
# initial plan review request
codex exec -m gpt-5.4 "このプランをレビューして。瑣末な点へのクソリプはしないで。致命的な点だけ指摘して: {plan_full_path} (ref: {CLAUDE.md_full_path})"

# updated plan review request
# resume --last をつけないと最初のレビューの文脈が失われるから注意
codex exec resume --last -m gpt-5.4 "プランを更新したからレビューして。瑣末な点へのクソリプはしないで。致命的な点だけ指摘して: {plan_full_path} (ref: {CLAUDE.md_full_path})"
```
