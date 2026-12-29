---
name: gtm-bidding-prototype
description: "⚠ 硬约束（最高优先级）：任何「生成 / 新建系统、模块、页面」的需求，**必须先输出「界面架构需求文档」并经用户明确确认，确认后的下一轮才写代码；禁止同一轮里既出需求文档又动工程**（复制模板、`pnpm install`、起预览、写 `.vue` / 路由 / 菜单都算）。本 skill 基于「GTM 竞价策略助手」设计演示工程（海信营销中心，我品价格巡检 / 竞品价格监控 / 重点产品表现 / 竞品上新提醒 / 每日重点工作 / AI 问数对话），产出带完整前端框架的可运行工程：Vue 3 + TypeScript + Vite 的 pnpm monorepo（PC 端 Naive UI + 移动端 Vant 4 + 两端共用的 shared 层），整个 demo 作为模板，demo 模式下全部接口返回浏览器内演示数据、无需后端，并自动安装依赖、过门禁、启动本地预览并输出可点击的预览链接（不生成二维码）。当用户要做 GTM 竞价策略助手 / 竞价策略 / 价格巡检 / 竞品监控 / 重点产品 / 竞品上新 / 每日重点工作的页面、模块或整套 demo，要「基于 GTM 工程改 / 新增页面」，或提到 gtm-tokens、GtmPage、GtmSection、GtmTable、GtmModal、GtmSheet、GtmSubBar、列表查询页 / 看板页页面模式、PC + 移动端同构 demo、组件画廊 #/_gallery 时使用。要新增或改动页面前，先输出需求文档并经用户确认再写代码；只要求预览现有整套 demo 时可直接复制模板并预览。覆盖需求规格化、页面模式选型、设计 token、PC / 移动端组件规范、数据流、导出、质量门禁与预览交付。"
---
# GTM 竞价策略助手 · 前端原型 Skill

把「GTM 竞价策略助手」设计演示工程沉淀成可复用的 skill：**产出始终是一个带完整前端框架、可直接运行的工程**，并**自动生成本地预览链接**。

## 🚦 最高优先级：两阶段强制门（先确认需求文档，再写代码）

**任何「生成 / 新建系统、模块、页面」的需求，必须分两个回合完成，禁止在同一轮里既出需求文档又出工程代码。**

| 阶段 | 你要做的 | 你**禁止**做的 |
|---|---|---|
| **阶段一（本轮）** | 先读 [page-catalog](references/overview/page-catalog.md) 看有没有现成页面 → 有限轮澄清（最多 1–2 轮，一次性打包问）→ 输出**界面架构需求文档** → 请用户确认或修改 → **结束本轮，停下等待** | ❌ 复制模板 / `scaffold.sh` / `pnpm install` / `preview.sh` / 起服务 / 写 `.vue`、路由、菜单<br>❌ 同一条回复里继续进入生成<br>❌ 自问自答「已确认，我继续」 |
| **阶段二（用户确认后的下一轮）** | 按已确认文档改 / 建页面 → 门禁 → 预览链接 → 交付 | ❌ 偏离已确认文档（要改先说明） |

**「已确认」的唯一标准**：用户在**看到需求文档之后**给出明确肯定（「确认」「可以」「按这个做」「开始开发」）。最初的需求、回答澄清问题、说「继续」但还没看到文档、你自己推断「应该没问题」，都**不算**。

**可跳过本门的情形**（从严，拿不准就走门）：① 已确认文档下的增量；② 纯样式 / 文案 / 单点微调（如「间距改 12」「按钮改次要」）；③ 用户**明确**说「不用出文档，直接做」；④ **只要求预览现有整套 demo**（复制模板 → 预览，不改页面）。

> 违反表现：一轮回复里同时有需求文档和 `src/**` 的改动。文档格式见 [requirement-intake](references/overview/requirement-intake.md)。

## 定位

- 面向**海信营销中心 GTM 竞价策略助手**的业务界面：价格巡检、竞品监控、重点产品、竞品上新、每日看板、AI 问数。要做的是这套体系里的页面或同类页面，**不是**通用中后台（通用 B 端用 `pangea-design-vue`）。
- **纯前端**：页面、路由、组件、样式、前端状态、演示数据。不产出后端；需要数据时用 demo 模式的演示数据（`shared/src/api/gtm/demo-api.ts`），要对接真实接口时只改前端请求层。
- 同时服务两类人：**产品经理**（要高保真 demo，对话 + 浏览器预览）和**开发**（要符合设计规范的界面）。差别只在数据来源，页面骨架一致。

## 模板：整个 demo

`assets/templates/gtm-starter/` 是活工程的完整快照（约 800 个文件 / 5.9MB，已评估可放 GitHub，见 [maintenance-and-publish](references/overview/maintenance-and-publish.md)）：

```
packages/web     PC 端：Vue 3 + Naive UI + Arco 图标 + ECharts，端口 1002，路径 /gtm/
packages/mobile  移动端 H5：Vue 3 + Vant 4 + ECharts，端口 1003，路径 /gtm/m/（375 设计稿，px 自动转 rem）
packages/shared  两端共用：token、接口与 demo 数据、composables、类型、工具
docs/            设计规范（与 references/design-system 相同）
```

已有页面、路由、数据 composable 一览：[page-catalog](references/overview/page-catalog.md)。

## 工作流（阶段二）

1. **脚手架**（新建工程时）：`scripts/scaffold.sh <目标目录>`（复制模板 + 安装依赖）。已有工程则跳过。
2. **读规范**，不要凭印象写：
   - 选页面模式 → [PC 页面模式](references/design-system/patterns/README.md) / [移动端页面模式](references/design-system/mobile/patterns/README.md)
   - 选组件 → [PC 组件索引](references/design-system/components/README.md) / [移动端组件索引](references/design-system/mobile/README.md)
   - token → [tokens.md](references/design-system/components/tokens.md)
3. **改 / 建页面**：按 [new-page-guide](references/overview/new-page-guide.md)（数据层 → 路由菜单 → 视图 → 新组件同步文档与画廊）。**优先复用现有页面和组件**。
4. **门禁**：[quality-gates](references/overview/quality-gates.md)。`preview.sh` 默认会跑 token 同步 + 所选端 demo 构建（静态版）。
5. **预览**：`scripts/preview.sh <工程目录> [pc|mobile|both] [--dev]`，默认构建静态版并托管（避免 dev 模式下 `gtm-*.vue` 被浏览器内容拦截器拦截导致空白页；`--dev` 才用热更新），输出 PC / 移动端 / 画廊 / 主要页面的预览链接（见 [preview-and-delivery](references/overview/preview-and-delivery.md)）。
6. **交付**：在回复里直接给**可点击的预览链接**（优先本次改动页面的直达地址），如实说明验证了什么、没验证什么。

## 铁律（违反就返工）

1. **颜色只用 token**：Less 用 `@gtm-*`，JS 用 `GTM_COLORS`，不写十六进制色值。改 token 只改 `shared/src/styles/gtm-tokens.less`，再 `pnpm gen:tokens`。
2. **PC 与移动端主色不同**：PC `#00AAA6`（primary-6），移动端 `#22BBB3`（primary-5）。移动端 JS 取主色用 `GTM_COLORS.primary5`，不要用 `primary`。
3. **先复用再新增**：组件、页面模式、导出函数、数据流 composable 都有现成的。新增组件必须同步文档和画廊。
4. **页面骨架固定**：PC `GtmPage`（标题栏操作顺序：刷新 → 导出 → 页面特有）；移动端固定 `GtmSubBar` + 滚动区 + 下拉刷新；底部必有 `GtmDataSource`。
5. **每个数据块外包 `GtmState`**（加载 / 失败可重试 / 空）；筛选「草稿 / 已提交」分离，PC 点「查询」、移动端点「确定」才提交并回到第 1 页。
6. **图标一致**：同一语义一个图标；移动端全部 `gtm-icon`（「下载」永远是 `name="download"`）。
7. **弹窗**：PC `GtmModal`（含表单传 `divided`；只有文字用 `size="xs"`）；移动端 `GtmSheet` / `GtmPagePopup`；删除确认用统一函数，不用 Popconfirm 或自拼。
8. **移动端写 px（375 设计稿）**；ECharts 画布内尺寸用 `useRemScale().px`；需保留状态的页面加进 `KEEP_ALIVE_PAGES`。
9. **不要在页面里改全局主题的单个组件尺寸**（如单独把某个按钮改成 32 高）；要改只改全局主题。
10. **需求文档确认前不动工程**（见顶部两阶段门）。

## 环境与已知限制

- Node ≥ 18；pnpm 9（没有时脚本自动 `npx pnpm@9.15.9`）。
- `.npmrc.example` 给出内网 npm 源的填写格式（复制为 `.npmrc` 并填入公司内网地址），PC 端依赖内部私有包 `@jhkfe/*`，**需在内网环境安装**。
- 原工程 `pnpm-lock.yaml` 与 `packages/mobile/package.json` 不一致，安装脚本会自动回退到普通安装并更新 lockfile。
- 工程里 `vue-tsc` 有少量**原有**类型报错，不作为门禁；门禁以 demo 构建通过为准，但新增 / 修改的文件不能新增报错。
- 公开上传 GitHub 前要处理内网域名，清单见 [maintenance-and-publish](references/overview/maintenance-and-publish.md)。

## 文件索引

| 要做什么 | 看哪里 |
|---|---|
| 写需求文档 | [requirement-intake](references/overview/requirement-intake.md) |
| 有哪些现成页面 / 路由 / 数据 | [page-catalog](references/overview/page-catalog.md) |
| 新增 / 改造页面的步骤 | [new-page-guide](references/overview/new-page-guide.md) |
| 门禁与自检清单 | [quality-gates](references/overview/quality-gates.md) |
| 预览链接与交付话术 | [preview-and-delivery](references/overview/preview-and-delivery.md) |
| 同步模板、体积评估、上传 GitHub | [maintenance-and-publish](references/overview/maintenance-and-publish.md) |
| 设计 token | [tokens.md](references/design-system/components/tokens.md) |
| PC 组件 / 页面模式 | [references/design-system/components](references/design-system/components/README.md)、[patterns](references/design-system/patterns/README.md) |
| 移动端组件 / 页面模式 | [references/design-system/mobile](references/design-system/mobile/README.md)、[patterns](references/design-system/mobile/patterns/README.md) |

脚本：`scripts/scaffold.sh`（新建工程）、`scripts/preview.sh`（预览 / 状态 / 停止）、`scripts/sync-template.sh`（从活工程同步模板与规范）。
