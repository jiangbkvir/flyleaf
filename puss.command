#!/usr/bin/env bash

# 扉页手动发布入口：把已提交的 dev 分支合并到 main，并原子推送 dev、main 与发布 Tag。
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

REMOTE="origin"
DEV="dev"
MAIN="main"
ASSUME_YES=0
PAUSE=1
VERSION_CHOICE=""
CHANGE_TYPE=""
RELEASE_VERSION=""
RELEASE_TAG=""
RELEASE_MERGE_MESSAGE=""
DEPLOY_ON_MERGE=0
ORIGINAL_MAIN=""
ORIGINAL_DEV=""
MAIN_TOUCHED=0
DEV_MOVED=0
PUBLISH_SUCCEEDED=0
RESTORE_UNCOMMITTED_BUMP=0
BUMP_COMMITTED=0
TAG_CREATED=0
USER_CANCELLED=0
VERIFIED_RELEASE_TREE=""

if [ -t 1 ] && [ -z "${NO_COLOR:-}" ] && [ "${TERM:-dumb}" != "dumb" ]; then
  C_RESET=$'\033[0m'
  C_BOLD=$'\033[1m'
  C_RED=$'\033[31m'
  C_GREEN=$'\033[32m'
  C_YELLOW=$'\033[33m'
  C_CYAN=$'\033[36m'
else
  C_RESET=""
  C_BOLD=""
  C_RED=""
  C_GREEN=""
  C_YELLOW=""
  C_CYAN=""
fi

log() { printf '%b➜%b %s\n' "$C_CYAN" "$C_RESET" "$*"; }
warn() { printf '%b⚠ 警告:%b %s\n' "$C_YELLOW" "$C_RESET" "$*" >&2; }
die() { printf '%b✖ 错误:%b %s\n' "$C_RED" "$C_RESET" "$*" >&2; exit 1; }

usage() {
  cat <<'EOF'
扉页手动发布入口

规则：
  - 只在 dev 分支开发并提交，main 只接收发布合并。
  - 业务改动必须预先在 dev 提交；本脚本不会自动提交未保存改动。
  - 只有 package.json 的 version 严格提升才会触发 Pages、Cloudflare、GitHub Release
    与 Chrome 应用商店发布；纯文档改动可选择不升级版本。
  - 版本提升时会在 main 合并提交上创建 vX.Y.Z 注释 Tag，并用 --atomic 同时
    推送 main、dev 与 Tag；纯文档不升级版本时原子推送 main 与 dev。
  - 日常只允许将 dev 快进推送到 origin/dev；main、Tag 与正式发布必须由管理员
    手动运行本脚本，Git hooks 会拒绝普通 push 更新 main 或 Tag。

用法：
  ./puss.command
      交互选择版本、确认后验证、合并并发布，适合 Finder 双击。

  ./puss.command --yes
      非交互确认；代码改动默认升级 patch，纯文档默认不升级版本。

  ./puss.command --yes --version minor
      指定升级 patch、minor、major、精确 X.Y.Z；纯文档可传 skip。

  ./puss.command --help
      查看帮助。

选项：
  -y, --yes             跳过发布确认
  -v, --version VALUE   patch | minor | major | X.Y.Z | skip
      --no-pause        结束后不等待按键
  -h, --help            显示帮助

说明：
  - 升级版本时，脚本会同步修改 package.json 与 package-lock.json，并创建
    chore(release): 发布 vX.Y.Z 提交。
  - 合并前只对同一代码树完整验证一次；脚本创建的版本提交与 main 合并提交
    会复用该结果，代码树不一致时直接停止，不跳过质量门禁。
  - 合并使用 --no-ff 保留 dev 提交历史；推送前会把本地 dev 指向同一个发布合并
    提交，确保远程 dev 与 main 始终保持一致。
  - 合并提交的标题与正文根据本次 dev 提交自动生成，标题包含版本号和主要更新
    摘要；纯文档合并不使用版本号。
  - 发布 Tag 推送失败时，脚本会清理本地新 Tag 并恢复本地 main。
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    -y|--yes)
      ASSUME_YES=1
      PAUSE=0
      shift
      ;;
    -v|--version)
      [ "$#" -ge 2 ] || die "--version 需要指定升级类型或版本号"
      VERSION_CHOICE="$2"
      shift 2
      ;;
    --version=*)
      VERSION_CHOICE="${1#*=}"
      shift
      ;;
    --no-pause)
      PAUSE=0
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      printf '未知参数：%s\n\n' "$1" >&2
      usage >&2
      exit 2
      ;;
  esac
done

wait_before_close() {
  if [ "$PAUSE" -eq 1 ] && [ -t 0 ] && [ -t 1 ]; then
    printf '\n按回车键关闭窗口...'
    read -r _ || true
  fi
}

cleanup() {
  local status=$?
  trap - EXIT
  set +e

  if [ "$USER_CANCELLED" -eq 1 ]; then
    status=0
  fi

  if [ "$MAIN_TOUCHED" -eq 1 ] && [ "$PUBLISH_SUCCEEDED" -ne 1 ]; then
    printf '%s\n' "正在恢复本地 main，远程分支不会被修改..." >&2
    if git rev-parse -q --verify MERGE_HEAD >/dev/null 2>&1; then
      git merge --abort >/dev/null 2>&1 || true
    fi
    if [ "$(git branch --show-current 2>/dev/null || true)" = "$MAIN" ] &&
      [ "$(git rev-parse HEAD 2>/dev/null || true)" != "$ORIGINAL_MAIN" ]; then
      git reset --keep "$ORIGINAL_MAIN" >/dev/null 2>&1 || {
        printf '%s\n' "警告：未能恢复本地 main，请检查 git status。" >&2
      }
    fi
    if [ "$DEV_MOVED" -eq 1 ]; then
      git branch -f "$DEV" "$ORIGINAL_DEV" >/dev/null 2>&1 || {
        printf '%s\n' "警告：未能恢复本地 dev，请检查 git status。" >&2
      }
    fi
    git switch "$DEV" >/dev/null 2>&1 || true
  fi

  if [ "$RESTORE_UNCOMMITTED_BUMP" -eq 1 ] && [ "$BUMP_COMMITTED" -ne 1 ]; then
    git restore --source=HEAD --staged --worktree -- \
      package.json package-lock.json >/dev/null 2>&1 || true
  fi

  if [ "$TAG_CREATED" -eq 1 ] && [ "$PUBLISH_SUCCEEDED" -ne 1 ]; then
    git tag -d "$RELEASE_TAG" >/dev/null 2>&1 || true
  fi

  if [ "$status" -ne 0 ]; then
    if [ "$PUBLISH_SUCCEEDED" -eq 1 ]; then
      printf '%b远程 main 已更新，但本地分支同步未完成；请检查 git status 并手动完成切换或快进。%b\n' "$C_YELLOW$C_BOLD" "$C_RESET" >&2
    else
      printf '%b发布已中止，未修改远程仓库。%b\n' "$C_RED$C_BOLD" "$C_RESET" >&2
    fi
  fi

  wait_before_close
  exit "$status"
}
trap cleanup EXIT

read_package_version() {
  node -e '
    const fs = require("node:fs")
    const value = JSON.parse(fs.readFileSync("package.json", "utf8")).version
    if (typeof value !== "string" || value.length === 0) process.exit(1)
    process.stdout.write(value)
  '
}

read_base_version() {
  if git cat-file -e "$REMOTE/$MAIN:package.json" 2>/dev/null; then
    git show "$REMOTE/$MAIN:package.json" | node -e '
      let input = ""
      process.stdin.setEncoding("utf8")
      process.stdin.on("data", (chunk) => { input += chunk })
      process.stdin.on("end", () => {
        const value = JSON.parse(input).version
        if (typeof value !== "string" || value.length === 0) process.exit(1)
        process.stdout.write(value)
      })
    '
  else
    printf '0.0.0'
  fi
}

print_version_options() {
  node -e '
    const [major, minor, patch] = process.argv[1].split(".").map(Number)
    if (![major, minor, patch].every(Number.isInteger)) process.exit(1)
    console.log(`  1) patch  ${major}.${minor}.${patch + 1}`)
    console.log(`  2) minor  ${major}.${minor + 1}.0`)
    console.log(`  3) major  ${major + 1}.0.0`)
    console.log("  4) custom 自定义 X.Y.Z")
  ' "$1"
}

prompt_version_choice() {
  local default_choice="$1"
  local answer=""
  local custom=""

  if [ "$CHANGE_TYPE" = "docs-only" ]; then
    printf '\n%b当前只有文档变更。%b\n' "$C_BOLD" "$C_RESET"
    printf '  0) 不升级版本（默认，合并后不部署）\n'
    printf '  以下选项仍可主动创建一次正式发布：\n'
    print_version_options "$CURRENT_VERSION"
    if [ ! -t 0 ]; then
      VERSION_CHOICE="$default_choice"
      return 0
    fi
    read -r -p "请选择 [0-4，回车使用默认]: " answer || true
    case "${answer:-0}" in
      0) VERSION_CHOICE="skip"; return 0 ;;
      1) VERSION_CHOICE="patch"; return 0 ;;
      2) VERSION_CHOICE="minor"; return 0 ;;
      3) VERSION_CHOICE="major"; return 0 ;;
      4)
        read -r -p "输入版本号 X.Y.Z: " custom
        [ -n "$custom" ] || die "版本号不能为空"
        VERSION_CHOICE="$custom"
        return 0
        ;;
      *) die "无效选择：$answer" ;;
    esac
  fi

  printf '\n%b选择本次发布的版本升级方式：%b\n' "$C_BOLD" "$C_RESET"
  print_version_options "$CURRENT_VERSION"
  if [ ! -t 0 ]; then
    VERSION_CHOICE="$default_choice"
    return 0
  fi
  read -r -p "请选择 [1-4，回车使用 patch]: " answer || true
  case "${answer:-1}" in
    1) VERSION_CHOICE="patch" ;;
    2) VERSION_CHOICE="minor" ;;
    3) VERSION_CHOICE="major" ;;
    4)
      read -r -p "输入版本号 X.Y.Z: " custom
      [ -n "$custom" ] || die "版本号不能为空"
      VERSION_CHOICE="$custom"
      ;;
    *) die "无效选择：$answer" ;;
  esac
}

current_branch="$(git branch --show-current 2>/dev/null || true)"
if [ -z "$current_branch" ]; then
  die "当前处于 detached HEAD，请先切到 dev 分支。"
fi
if [ "$current_branch" != "$DEV" ]; then
  die "只能在 dev 分支运行发布脚本；当前分支是 ${current_branch}。"
fi

for marker in MERGE_HEAD REBASE_HEAD CHERRY_PICK_HEAD REVERT_HEAD; do
  if git rev-parse -q --verify "$marker" >/dev/null 2>&1; then
    die "仓库存在未完成的 Git 操作（${marker}），请先处理。"
  fi
done
if [ -d "$(git rev-parse --git-path rebase-merge)" ] ||
  [ -d "$(git rev-parse --git-path rebase-apply)" ]; then
  die "仓库存在未完成的 rebase，请先处理。"
fi

if [ -n "$(git status --porcelain=v1)" ]; then
  die "工作树不干净。请先在 dev 提交或处理全部改动，再运行发布脚本。"
fi

command -v node >/dev/null 2>&1 || die "未找到 Node.js，请先安装项目要求的 Node.js 22。"
[ -f scripts/release.mjs ] || die "缺少 scripts/release.mjs，请先同步 dev 分支。"
[ -f scripts/release-message.mjs ] || die "缺少 scripts/release-message.mjs，请先同步 dev 分支。"
[ -f scripts/setup-hooks.sh ] || die "缺少 scripts/setup-hooks.sh。"

hooks_path="$(git config --get core.hooksPath || true)"
if [ "$hooks_path" != ".githooks" ]; then
  log "安装仓库 Git hooks..."
  bash scripts/setup-hooks.sh
fi

log "同步 origin/main..."
git fetch --prune "$REMOTE" "$MAIN"

git rev-parse --verify "$REMOTE/$MAIN" >/dev/null 2>&1 ||
  die "找不到 ${REMOTE}/${MAIN}。"
remote_dev_ref="$(git ls-remote --heads "$REMOTE" "refs/heads/$DEV" 2>/dev/null)" ||
  die "无法检查远程 ${DEV} 分支，请确认网络和远程仓库可用后重试。"
if [ -n "$remote_dev_ref" ]; then
  log "同步 origin/dev..."
  git fetch --prune "$REMOTE" "$DEV"
  git merge-base --is-ancestor "$REMOTE/$DEV" "$DEV" ||
    die "$REMOTE/$DEV 不是本地 $DEV 的祖先。请先合并远程 dev 后重试。"
fi
git merge-base --is-ancestor "$REMOTE/$MAIN" HEAD ||
  die "$REMOTE/$MAIN 尚未包含在 dev 中。请先把 dev rebase 到最新 $REMOTE/$MAIN 后再发布。"

git rev-parse --verify "$MAIN" >/dev/null 2>&1 ||
  die "找不到本地 ${MAIN} 分支。请先创建并同步 ${MAIN} 后再发布。"
local_main="$(git rev-parse "$MAIN")"
remote_main="$(git rev-parse "$REMOTE/$MAIN")"
if [ "$local_main" != "$remote_main" ]; then
  die "本地 main 与 $REMOTE/$MAIN 不一致。请先确认为什么存在未推送提交或未同步状态。"
fi

if [ -z "$(git diff --name-only "$REMOTE/$MAIN...$DEV")" ]; then
  die "dev 相对 ${REMOTE}/${MAIN} 没有可合并的提交。"
fi

log "检查改动类型..."
CHANGE_TYPE="$(node scripts/release.mjs classify --base "$REMOTE/$MAIN")"
if [ "$CHANGE_TYPE" != "docs-only" ] && [ "$CHANGE_TYPE" != "deployable" ]; then
  die "版本脚本返回了未知改动类型：$CHANGE_TYPE"
fi

CURRENT_VERSION="$(node scripts/release.mjs version)"
BASE_VERSION="$(read_base_version)"
ALREADY_BUMPED="$(node scripts/release.mjs should-deploy --base "$REMOTE/$MAIN")"

if [ "$ALREADY_BUMPED" = "true" ]; then
  log "dev 已将版本从 ${BASE_VERSION} 提升到 ${CURRENT_VERSION}。"
  case "${VERSION_CHOICE:-}" in
    ""|"$CURRENT_VERSION") ;;
    *)
      die "dev 已提升版本到 ${CURRENT_VERSION}；请勿再传 --version ${VERSION_CHOICE}，不传参数或传入当前版本即可。"
      ;;
  esac
  RELEASE_VERSION="$CURRENT_VERSION"
  DEPLOY_ON_MERGE=1
else
  if [ -z "$VERSION_CHOICE" ]; then
    if [ "$ASSUME_YES" -eq 1 ]; then
      if [ "$CHANGE_TYPE" = "docs-only" ]; then
        VERSION_CHOICE="skip"
      else
        VERSION_CHOICE="patch"
      fi
    else
      prompt_version_choice "$([ "$CHANGE_TYPE" = "docs-only" ] && printf skip || printf patch)"
    fi
  fi

  if [ "$VERSION_CHOICE" = "skip" ]; then
    if [ "$CHANGE_TYPE" != "docs-only" ]; then
      die "检测到可部署改动，不能跳过版本升级。请选择 patch、minor、major 或自定义版本。"
    fi
    RELEASE_VERSION="$CURRENT_VERSION"
    DEPLOY_ON_MERGE=0
  else
    case "$VERSION_CHOICE" in
      patch|minor|major|skip) ;;
      *)
        if ! [[ "$VERSION_CHOICE" =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]; then
          die "版本号必须为数字 X.Y.Z，例如 3.1.0。"
        fi
        ;;
    esac

    if [ "$VERSION_CHOICE" = "skip" ]; then
      die "详细版本值不能为 skip。"
    fi

    log "更新 package.json 与 package-lock.json 版本..."
    RELEASE_VERSION="$(node scripts/release.mjs bump "$VERSION_CHOICE")"
    RESTORE_UNCOMMITTED_BUMP=1

    node scripts/release.mjs validate >/dev/null
    deploy_check="$(node scripts/release.mjs should-deploy --base "$REMOTE/$MAIN")"
    if [ "$deploy_check" != "true" ]; then
      die "新版本 ${RELEASE_VERSION} 没有严格高于 ${REMOTE}/${MAIN} 的版本 ${BASE_VERSION}。"
    fi
    DEPLOY_ON_MERGE=1
  fi
fi

if [ "$DEPLOY_ON_MERGE" -eq 1 ]; then
  RELEASE_TAG="v$RELEASE_VERSION"
  if git rev-parse -q --verify "refs/tags/$RELEASE_TAG" >/dev/null 2>&1; then
    die "本地已存在 Tag ${RELEASE_TAG}；为避免覆盖历史发布，请检查后删除本地 Tag 再重试。"
  fi
  if ! remote_tag="$(git ls-remote --tags "$REMOTE" "refs/tags/$RELEASE_TAG" 2>/dev/null)"; then
    die "无法检查远程 Tag ${RELEASE_TAG}，请确认网络和远程仓库可用后重试。"
  fi
  if [ -n "$remote_tag" ]; then
    die "远程 ${REMOTE} 已存在 Tag ${RELEASE_TAG}；禁止覆盖已有发布，请提升版本后重试。"
  fi
fi

printf '\n%b发布摘要%b\n' "$C_BOLD$C_CYAN" "$C_RESET"
printf '  分支：%s → %s\n' "$DEV" "$MAIN"
printf '  改动：%s\n' "$([ "$CHANGE_TYPE" = "docs-only" ] && printf '仅文档' || printf '包含可部署代码')"
printf '  版本：%s' "$RELEASE_VERSION"
if [ "$DEPLOY_ON_MERGE" -eq 1 ]; then
  if [ "$RELEASE_VERSION" = "$BASE_VERSION" ]; then
    printf '（版本未变化，仅合并，不创建 Tag）\n'
  else
    printf ' → 将创建 %s 并触发自动部署\n' "$RELEASE_TAG"
  fi
else
  printf '（不升级版本，不触发部署）\n'
fi
printf '  提交数：%s\n\n' "$(git rev-list --count "$REMOTE/$MAIN..$DEV")"

if [ "$ASSUME_YES" -ne 1 ]; then
  if [ ! -t 0 ]; then
    die "当前不是交互终端，请使用 --yes，或通过 --version 指定版本策略。"
  fi
  read -r -p "确认合并 dev 到 main 并推送？[y/N] " answer || true
  case "$answer" in
    y|Y|yes|YES) ;;
    *)
      USER_CANCELLED=1
      printf '已取消发布。\n'
      exit 0
      ;;
  esac
fi

log "运行完整质量门禁..."
if ! npm run verify; then
  die "npm run verify 未通过，已停止发布。"
fi
log "构建并校验浏览器扩展..."
if ! npm run build:extension; then
  die "扩展构建未通过，已停止发布。"
fi

if [ "$RESTORE_UNCOMMITTED_BUMP" -eq 1 ]; then
  log "提交版本升级..."
  if ! git add package.json package-lock.json; then
    die "暂存版本文件失败，已停止发布。"
  fi
  VERIFIED_RELEASE_TREE="$(git write-tree)" ||
    die "计算已验证代码树失败，已停止发布。"
  if ! PUSS_COMMAND_VERIFIED_TREE="$VERIFIED_RELEASE_TREE" \
    git commit -m "chore(release): 发布 v$RELEASE_VERSION"; then
    die "创建版本提交失败，已停止发布。"
  fi
  RESTORE_UNCOMMITTED_BUMP=0
  BUMP_COMMITTED=1
fi

VERIFIED_RELEASE_TREE="$(git rev-parse "HEAD^{tree}")" ||
  die "读取已验证代码树失败，已停止合并。"

if [ -n "$(git status --porcelain=v1)" ]; then
  die "验证后工作树出现未提交改动，已停止合并。请检查生成文件后重试。"
fi

ORIGINAL_MAIN="$(git rev-parse "$MAIN")"
if [ "$ORIGINAL_MAIN" != "$(git rev-parse "$REMOTE/$MAIN")" ]; then
  die "发布期间 ${REMOTE}/${MAIN} 发生变化，请重新运行脚本。"
fi

if [ "$DEPLOY_ON_MERGE" -eq 1 ]; then
  MERGE_MODE="release"
else
  MERGE_MODE="docs"
fi
if ! RELEASE_MERGE_MESSAGE="$(node scripts/release-message.mjs \
  --base "$ORIGINAL_MAIN" --head "$DEV" --mode "$MERGE_MODE" \
  --version "$RELEASE_VERSION")"; then
  die "生成合并说明失败，已停止发布。"
fi
if [ -z "$RELEASE_MERGE_MESSAGE" ]; then
  die "合并说明为空，已停止发布。"
fi

log "切换到 main 并合并 dev..."
if ! git switch "$MAIN"; then
  die "无法切换到 main。"
fi
MAIN_TOUCHED=1
if [ "$(git rev-parse HEAD)" != "$ORIGINAL_MAIN" ]; then
  die "本地 main 在切换后发生偏移。"
fi

if ! PUSS_COMMAND_ALLOW_MAIN_COMMIT=1 \
  PUSS_COMMAND_VERIFIED_TREE="$VERIFIED_RELEASE_TREE" \
  git merge --no-ff -m "$RELEASE_MERGE_MESSAGE" "$DEV"; then
  die "合并 dev 到 main 失败，请解决可能的分支冲突。"
fi

ORIGINAL_DEV="$(git rev-parse "$DEV")"
log "将本地 dev 指向发布合并提交，确保两个分支同步推送..."
if ! git branch -f "$DEV" HEAD; then
  die "无法把本地 dev 指向发布合并提交。"
fi
DEV_MOVED=1

if [ "$DEPLOY_ON_MERGE" -eq 1 ]; then
  log "创建发布 Tag ${RELEASE_TAG}..."
  if ! git tag -a "$RELEASE_TAG" -m "扉页 Flyleaf ${RELEASE_TAG}" HEAD; then
    die "创建发布 Tag 失败，已停止推送。"
  fi
  TAG_CREATED=1

  log "原子推送 main、dev 与 Tag ${RELEASE_TAG}..."
  if ! PUSS_COMMAND_ALLOW_PUSH=1 git push --atomic "$REMOTE" "$MAIN" "$DEV" "refs/tags/$RELEASE_TAG"; then
    die "推送 main、dev 与 Tag 失败，原子推送未完成，本地合并将恢复到发布前状态。"
  fi
else
  log "原子推送 main 与 dev（纯文档合并，不创建 Tag）..."
  if ! PUSS_COMMAND_ALLOW_PUSH=1 git push --atomic "$REMOTE" "$MAIN" "$DEV"; then
    die "推送 main 与 dev 失败，原子推送未完成，本地合并将恢复到发布前状态。"
  fi
fi

PUBLISH_SUCCEEDED=1
MAIN_TOUCHED=0

log "推送成功，切回 dev 并同步发布提交..."
git switch "$DEV"
git merge --ff-only "$MAIN"

printf '\n%b发布完成：v%s%b\n' "$C_GREEN$C_BOLD" "$RELEASE_VERSION" "$C_RESET"
if [ "$DEPLOY_ON_MERGE" -eq 1 ]; then
  printf '已原子推送 main、dev 与 %s；GitHub Actions 将执行版本门禁、创建或校验 Tag，并发布 Cloudflare、Pages 与应用商店。\n' "$RELEASE_TAG"
else
  printf '本次未提升版本，已同步 main 与 dev，不会触发部署 workflow。\n'
fi
