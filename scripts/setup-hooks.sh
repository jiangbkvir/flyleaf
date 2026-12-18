#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

git config core.hooksPath .githooks
chmod +x .githooks/pre-commit .githooks/commit-msg .githooks/pre-push puss.command scripts/setup-hooks.sh

printf '已启用仓库 Git hooks：%s\n' "$(git config --get core.hooksPath)"
printf '提交信息必须使用中文 Conventional Commits；提交仅允许在 dev。\n'
printf 'main 发布与所有 push 必须通过 ./puss.command。\n'
