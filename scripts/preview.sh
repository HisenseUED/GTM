#!/usr/bin/env bash
# 启动 GTM 工程的本地预览，并输出可点击的预览链接（PC / 移动端 / 组件画廊 / 主要页面）。
#
# 用法：
#   scripts/preview.sh <项目目录> [pc|mobile|both] [--no-gate]   启动预览（默认 both，先过门禁）
#   scripts/preview.sh status <项目目录>                          查看当前预览链接
#   scripts/preview.sh stop <项目目录>                            停止预览服务
#
# 流程：依赖缺失则安装 → 门禁（token 同步 + 所选端 demo 构建）→ 后台启动 vite（demo 模式，不需要后端）
#       → 等待就绪并解析实际端口（端口被占用时 vite 会自动顺延）→ 打印链接。
# 日志与进程号在 <项目目录>/.preview/。
set -uo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
# shellcheck source=/dev/null
. "$SKILL_DIR/scripts/_pnpm.sh"

CMD="start"
case "${1:-}" in
  stop|status) CMD="$1"; shift ;;
esac
PROJECT="${1:-}"
SCOPE="${2:-both}"
GATE=1
for arg in "$@"; do [ "$arg" = "--no-gate" ] && GATE=0; done
[ "$SCOPE" = "--no-gate" ] && SCOPE="both"

if [ -z "$PROJECT" ] || [ ! -d "$PROJECT/packages/web" ]; then
  echo "用法：preview.sh [stop|status] <项目目录> [pc|mobile|both] [--no-gate]" >&2
  echo "✗ 项目目录无效：${PROJECT:-（未提供）}" >&2
  exit 1
fi
PROJECT="$(cd "$PROJECT" && pwd)"
STATE="$PROJECT/.preview"
mkdir -p "$STATE"

strip_ansi() { sed -E $'s/\x1b\\[[0-9;]*[A-Za-z]//g'; }
alive() { [ -f "$1" ] && kill -0 "$(cat "$1")" 2>/dev/null; }

stop_all() {
  for end in web mobile; do
    if alive "$STATE/$end.pid"; then
      kill "$(cat "$STATE/$end.pid")" 2>/dev/null && echo "✓ 已停止 $end 预览（pid $(cat "$STATE/$end.pid")）"
    fi
    rm -f "$STATE/$end.pid"
  done
}

# 从日志解析 vite 实际监听地址：输出 "本机地址 局域网地址"
parse_urls() {
  local log="$1" local_url net_url
  local_url="$(strip_ansi < "$log" | grep -E 'Local:' | tail -1 | grep -oE 'http://[^ ]+' | head -1)"
  net_url="$(strip_ansi < "$log" | grep -E 'Network:' | tail -1 | grep -oE 'http://[^ ]+' | head -1)"
  echo "$local_url $net_url"
}

print_links() {
  local want_pc="$1" want_mobile="$2" wl wn ml mn
  echo ""
  echo "✓ 预览已就绪（demo 模式：数据为浏览器内演示数据，无需后端）"
  if [ "$want_pc" = "1" ] && [ -f "$STATE/web.log" ]; then
    read -r wl wn <<<"$(parse_urls "$STATE/web.log")"
    echo ""
    echo "PC 端"
    echo "  本机      ${wl}#/daily-work"
    [ -n "$wn" ] && echo "  局域网    ${wn}#/daily-work"
    echo "  组件画廊  ${wl}#/_gallery"
    echo "  其他页面  ${wl}#/price-inspection   #/competitor-monitor   #/key-model   #/launch   #/history   #/chat"
  fi
  if [ "$want_mobile" = "1" ] && [ -f "$STATE/mobile.log" ]; then
    read -r ml mn <<<"$(parse_urls "$STATE/mobile.log")"
    echo ""
    echo "移动端（桌面浏览器里会显示为居中的手机宽度栏）"
    echo "  本机      ${ml}#/daily-work"
    [ -n "$mn" ] && echo "  局域网(手机)  ${mn}#/daily-work"
    echo "  组件画廊  ${ml}#/_gallery"
    echo "  其他页面  ${ml}#/price-inspection   #/competitor-monitor   #/key-model   #/launch   #/history"
  fi
  echo ""
  echo "停止预览：scripts/preview.sh stop \"$PROJECT\""
}

case "$CMD" in
  stop)
    stop_all
    exit 0
    ;;
  status)
    pc=0; mb=0
    alive "$STATE/web.pid" && pc=1
    alive "$STATE/mobile.pid" && mb=1
    if [ "$pc$mb" = "00" ]; then echo "当前没有运行中的预览服务"; exit 0; fi
    print_links "$pc" "$mb"
    exit 0
    ;;
esac

WANT_PC=0; WANT_MOBILE=0
case "$SCOPE" in
  pc) WANT_PC=1 ;;
  mobile) WANT_MOBILE=1 ;;
  both|"") WANT_PC=1; WANT_MOBILE=1 ;;
  *) echo "✗ 端参数应为 pc | mobile | both，收到：$SCOPE" >&2; exit 1 ;;
esac

# 1. 依赖
if [ ! -d "$PROJECT/node_modules" ] || [ ! -d "$PROJECT/packages/web/node_modules" ]; then
  echo "… 安装依赖（首次较慢）"
  (cd "$PROJECT" && install_deps) || { echo "✗ 依赖安装失败" >&2; exit 1; }
fi

# 2. 门禁：token 同步 + 所选端 demo 构建（不在工程里留下 dist）
if [ "$GATE" = "1" ]; then
  echo "… 质量门禁"
  if [ -f "$PROJECT/scripts/gen-gtm-tokens.mjs" ]; then
    (cd "$PROJECT" && node scripts/gen-gtm-tokens.mjs --check) || { echo "✗ token 与 Less 不同步：运行 node scripts/gen-gtm-tokens.mjs 后重试" >&2; exit 1; }
  fi
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  for end in web mobile; do
    [ "$end" = "web" ] && [ "$WANT_PC" = "0" ] && continue
    [ "$end" = "mobile" ] && [ "$WANT_MOBILE" = "0" ] && continue
    if ! (cd "$PROJECT/packages/$end" && ./node_modules/.bin/vite build --config vite.config.ts --mode demo --outDir "$TMP/$end" --emptyOutDir >"$STATE/gate-$end.log" 2>&1); then
      echo "✗ $end 端构建失败，最后 30 行：" >&2
      strip_ansi < "$STATE/gate-$end.log" | tail -30 >&2
      exit 1
    fi
    echo "  ✓ $end 构建通过"
  done
fi

# 3. 启动（已在运行则复用）
start_end() {
  local end="$1" dir="$PROJECT/packages/$1"
  if alive "$STATE/$end.pid"; then
    echo "  = $end 预览已在运行（pid $(cat "$STATE/$end.pid")），复用"
    return 0
  fi
  : > "$STATE/$end.log"
  # 注意：先 cd 再单独后台启动。写成 "cd && nohup … &" 会把整个列表放进持有标准输出的子 shell，调用方会一直等不到脚本结束
  (
    cd "$dir" || exit 1
    nohup ./node_modules/.bin/vite --config vite.config.ts --mode demo --host 0.0.0.0 </dev/null >"$STATE/$end.log" 2>&1 &
    echo $! > "$STATE/$end.pid"
  )
  local i=0
  while [ $i -lt 90 ]; do
    if strip_ansi < "$STATE/$end.log" | grep -q 'Local:'; then return 0; fi
    if ! alive "$STATE/$end.pid"; then
      echo "✗ $end 预览进程提前退出，日志：" >&2
      strip_ansi < "$STATE/$end.log" | tail -20 >&2
      return 1
    fi
    sleep 1; i=$((i + 1))
  done
  echo "✗ $end 预览 90 秒内未就绪，日志：$STATE/$end.log" >&2
  return 1
}

echo "… 启动预览服务"
[ "$WANT_PC" = "1" ] && { start_end web || exit 1; }
[ "$WANT_MOBILE" = "1" ] && { start_end mobile || exit 1; }

print_links "$WANT_PC" "$WANT_MOBILE" | tee "$STATE/links.txt"
