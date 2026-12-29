#!/usr/bin/env bash
# 把「GTM竞价策略助手」活工程同步成 skill 模板（assets/templates/gtm-starter）和设计规范（references/design-system）。
#
# 用法：scripts/sync-template.sh [源工程目录]
#   源工程目录必须传入（GTM 竞价策略助手前端工程的本地路径），或用环境变量 GTM_SRC 指定
#
# 会排除：依赖与构建产物、AI 工具过程目录、含 token 的 .mcp.json、环境专属 .env.*、内网部署配置；
# 并把 .env 里的内网网关地址脱敏（demo 模式不需要它们）。
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="${1:-${GTM_SRC:-}}"
if [ -z "$SRC" ]; then echo "✗ 请传入源工程目录，或设置 GTM_SRC" >&2; exit 1; fi
DST="$SKILL_DIR/assets/templates/gtm-starter"

if [ ! -f "$SRC/package.json" ] || [ ! -d "$SRC/packages/web" ]; then
  echo "✗ 源工程目录不对：${SRC}（需要含 package.json 与 packages/web）" >&2
  exit 1
fi

mkdir -p "$DST"
rsync -a --delete \
  --exclude 'node_modules' --exclude '.git' --exclude 'dist' --exclude 'dist-relative' \
  --exclude '.trellis' --exclude '.qoder' --exclude 'openspec' --exclude '.kiro' \
  --exclude '.mcp.json' --exclude '.DS_Store' --exclude '*.tsbuildinfo' --exclude '*-E' \
  --exclude 'AGENTS.md' --exclude 'CONTRIBUTING.md' --exclude 'CONTRIBUTING.en.md' \
  --exclude '.env.dev' --exclude '.env.development' --exclude '.env.prod' --exclude '.env.test' \
  --exclude 'deploy' --exclude 'license' --exclude '.preview' \
  "$SRC/" "$DST/"

# .env 脱敏：联调网关地址在 demo 模式下用不到，替换为占位
python3 - "$DST/.env" <<'PY'
import re, sys
p = sys.argv[1]
t = open(p, encoding='utf8').read()
t = re.sub(r'^(VITE_MSC_GATEWAY\s*=\s*).*$', r'\1"http://localhost:9999"', t, flags=re.M)
t = re.sub(r'^(VITE_GTM_GATEWAY\s*=\s*).*$', r'\1"http://localhost:9999"', t, flags=re.M)
open(p, 'w', encoding='utf8').write(t)
PY

# 模板自己的 README 与 .gitignore 补充
cp "$SKILL_DIR/assets/README.template.md" "$DST/README.md"
grep -qxF '.preview' "$DST/.gitignore" 2>/dev/null || printf '\n# 预览服务的日志与进程号（scripts/preview.sh 生成）\n.preview\n' >> "$DST/.gitignore"

# 设计规范：整份 docs 同步到 references（保持目录结构，文档内相对链接才有效）
rm -rf "$SKILL_DIR/references/design-system"
mkdir -p "$SKILL_DIR/references/design-system"
rsync -a "$SRC/docs/" "$SKILL_DIR/references/design-system/"

files=$(find "$DST" -type f | wc -l | tr -d ' ')
size=$(du -sk "$DST" | cut -f1)
echo "✓ 已同步模板：$DST"
echo "  文件数 ${files}，大小 ${size} KB"
echo "  设计规范：$SKILL_DIR/references/design-system"
