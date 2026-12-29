# gtm-bidding-prototype

「GTM 竞价策略助手」前端原型 skill：带完整前端框架的可运行 Vue 3 + TypeScript + Vite pnpm monorepo（PC 端 Naive UI + 移动端 Vant 4 + 共用 shared 层）。demo 模式下全部接口返回浏览器内演示数据，无需后端。

- 入口：[SKILL.md](SKILL.md)
- 工程模板：`assets/templates/gtm-starter/`
- 脚本：`scripts/scaffold.sh`（复制模板）、`scripts/preview.sh`（安装依赖并起预览）、`scripts/sync-template.sh`（从活工程同步模板）

## 安装

把本仓库克隆到 `<工作区>/.kiro/skills/gtm-bidding-prototype/`（目录名需为 `gtm-bidding-prototype`）。

## 注意

模板的 `.npmrc.example` 给出内网 npm 源的填写格式（复制为 `.npmrc` 并填入公司内网地址），且 PC 端依赖内部私有包 `@jhkfe/*`，需要在公司内网环境下安装。详见 [references/overview/maintenance-and-publish.md](references/overview/maintenance-and-publish.md)。

## 版本管理

语义化版本，打 `vX.Y.Z` 标签；每次发布在 [CHANGELOG.md](CHANGELOG.md) 顶部追加条目。
