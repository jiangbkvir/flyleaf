#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

git config core.hooksPath .githooks
chmod +x .githooks/pre-commit .githooks/commit-msg .githooks/pre-push puss.command scripts/setup-hooks.sh

printf '已启用仓库 Git hooks：%s\n' "$(git config --get core.hooksPath)"
printf '提交信息必须使用中文 Conventional Commits；提交仅允许在 dev。\n'
printf '每次提交都会运行 npm test，任一测试失败将拒绝提交。\n'
printf '普通 push 只允许当前 dev 快进推送到 origin/dev。\n'
printf 'main、Tag 与正式发布必须由管理员手动运行 ./puss.command。\n'
