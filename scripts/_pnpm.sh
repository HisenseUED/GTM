#!/usr/bin/env bash
# 公共函数：统一调用 pnpm（本机没装 pnpm 时回退到 npx pnpm@<版本>）。被 scaffold.sh / preview.sh 引用。
PNPM_VERSION="9.15.9"

run_pnpm() {
  if command -v pnpm >/dev/null 2>&1; then
    pnpm "$@"
  else
    npx -y "pnpm@${PNPM_VERSION}" "$@"
  fi
}

# 安装依赖：先按 lockfile 严格安装（可复现）；lockfile 与 package.json 不一致时回退到普通安装（会更新 lockfile）
install_deps() {
  if run_pnpm install --frozen-lockfile; then
    return 0
  fi
  echo "! lockfile 与 package.json 不一致，改用普通安装（会更新 pnpm-lock.yaml）"
  run_pnpm install --no-frozen-lockfile
}
