#!/usr/bin/env bash
# 基于 skill 模板创建一个新的 GTM 前端工程（PC + 移动端 + shared 的 pnpm monorepo）。
#
# 用法：scripts/scaffold.sh <目标目录> [--no-install]
#   目标目录不存在或为空才会创建；默认会安装依赖（pnpm 9，没有 pnpm 时自动用 npx pnpm）。
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TEMPLATE="$SKILL_DIR/assets/templates/gtm-starter"
TARGET="${1:-}"
INSTALL=1
[ "${2:-}" = "--no-install" ] && INSTALL=0

if [ -z "$TARGET" ]; then
  echo "用法：scaffold.sh <目标目录> [--no-install]" >&2
  exit 1
fi
if [ ! -f "$TEMPLATE/package.json" ]; then
  echo "✗ 找不到模板：${TEMPLATE}（先运行 scripts/sync-template.sh）" >&2
  exit 1
fi
if [ -e "$TARGET" ] && [ -n "$(ls -A "$TARGET" 2>/dev/null)" ]; then
  echo "✗ 目标目录已存在且非空：${TARGET}（不覆盖已有工程）" >&2
  exit 1
fi

mkdir -p "$TARGET"
rsync -a "$TEMPLATE/" "$TARGET/"
echo "✓ 已复制模板到：$TARGET"

if [ "$INSTALL" = "1" ]; then
  # shellcheck source=/dev/null
  . "$SKILL_DIR/scripts/_pnpm.sh"
  echo "… 安装依赖（pnpm ${PNPM_VERSION}，可能需要几分钟）"
  (cd "$TARGET" && install_deps) || {
    echo "✗ 依赖安装失败：检查网络，以及 .npmrc 里的内网 npm 源（参考 .npmrc.example 填写）（@jhkfe 私有包需在内网环境安装）" >&2
    exit 1
  }
  echo "✓ 依赖安装完成"
fi

echo "下一步：scripts/preview.sh \"$TARGET\" both"
