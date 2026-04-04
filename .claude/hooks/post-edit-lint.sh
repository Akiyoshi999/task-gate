#!/usr/bin/env bash
set -euo pipefail

input="$(cat)"
file="$(jq -r '.tool_input.file_path // .tool_input.path // empty' <<< "$input")"

# 対象外ファイルはスキップ
if [[ "$file" != *.ts ]] && [[ "$file" != *.tsx ]] && [[ "$file" != *.js ]] && [[ "$file" != *.jsx ]]; then
  exit 0
fi

# biome でフォーマット
if pnpm exec biome format --write "$file" >/dev/null 2>&1; then
  true
fi

# oxlint で自動修正
if pnpm exec oxlint --fix "$file" >/dev/null 2>&1; then
  true
fi

# oxlint で診断取得 (修正しきれなかった警告・エラーを Claude に伝える)
diag="$(pnpm exec oxlint "$file" 2>&1 | head -20)"

if [[ -n "$diag" ]]; then
  jq -Rn --arg msg "$diag" '{
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: $msg
    }
  }'
fi
