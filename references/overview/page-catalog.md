# 页面清单：模板里已有的页面（整个 demo）

模板就是完整的「GTM 竞价策略助手」设计演示。新需求先看这里：**有没有现成页面可以直接改**，没有再按[页面模式](../design-system/patterns/README.md)新建。

## PC 端（`packages/web`，hash 路由，base `/gtm/`）

| 路由 | 页面 | 模式 | 视图目录 | 数据 composable（shared） |
| --- | --- | --- | --- | --- |
| `#/daily-work` | 每日重点工作 | 看板页 | `views/gtm/daily-work/` | `use-daily-work`、`use-key-product-manage` |
| `#/price-inspection` | 我品价格巡检 | 列表查询页 | `views/gtm/price-inspection/` | `use-price-inspection` |
| `#/competitor-monitor` | 竞品价格监控 | 列表查询页 | `views/gtm/competitor-monitor/` | `use-competitor-monitor` |
| `#/key-model` | 重点产品表现（周 / 月） | 列表查询页 | `views/gtm/key-model/` | `use-key-model` |
| `#/launch` | 竞品上新提醒 | 列表查询页 | `views/gtm/launch/` | `use-launch` |
| `#/history` | 历史对话 | 简单列表页 | `views/gtm/history/` | —— |
| `#/help` | 帮助中心 | 静态页 | `views/gtm/help/` | —— |
| `#/chat/:id?` | 新对话 / 会话详情（AI 问数，含数据结果块、澄清卡、引用追问） | 对话页 | `views/gtm/chat/` | `use-gtm-qa-chat`、`use-data-result` |
| `#/admin/files` | 文件库（整页，无侧栏） | 简单列表 + 预览弹窗 | `views/gtm/admin/files.vue` | —— |
| `#/_gallery` | 组件画廊（仅 demo 模式） | —— | `views/gtm/_gallery/` | —— |

## 移动端（`packages/mobile`，hash 路由，base `/gtm/m/`）

路由与 PC 对应：`daily-work`、`price-inspection`、`competitor-monitor`、`key-model`、`launch`、`chat/:id?`、`history`、`help`、`admin/files`，另有移动端独有的整页 `evidence`（证据链）、`launch-detail`（竞品百科），以及 `_gallery`。视图在 `packages/mobile/src/views/gtm/<页面>/`。

## 共用资产（`packages/shared`）

| 目录 | 内容 |
| --- | --- |
| `src/styles/gtm-tokens.less` | **设计 token 唯一来源**（改完运行 `pnpm gen:tokens`，生成 `constants/gtm-tokens.ts` 和 `docs/components/tokens.md`） |
| `src/constants/gtm.ts` | 路由名 `GTM_ROUTES`、页面更新说明 `PAGE_UPDATE_NOTES`、功能开关 `SHOW_*`、文案 `GTM_TIPS`、选项常量 |
| `src/api/gtm/*.ts` | 各页面接口；`request.ts` 在 demo 模式下转给 `demo-api.ts` 的 `handleDemoApi(path, body)` 返回演示数据 |
| `src/composables/gtm/` | 每页一个 `use-xxx`：`filter`（草稿）/ `submitted`（已提交）/ 各数据块 `useAsyncData` / `query` `reset` `loadAll` |
| `src/utils/gtm-*.ts`、`gtm-data/` | 筛选、格式化、导出（CSV / xlsx）、数据结果块工具 |
| `src/types/gtm*.ts` | 业务类型 |

## 业务术语（写需求文档时对齐用词）

- **我品 / 竞品**：自有品牌（海信、Vidda 等）/ 竞争品牌（TCL、小米、创维、美的…）。
- **预警等级**：严重 / 紧急 / 一般 / 正常（由到手价与**月度底价**的比值判定：≤95% 严重，95%–98% 紧急，98%–底价 一般，>底价 正常）。
- **处理状态**：待处理 / 处理中 / 已处理 / 已忽略（只有「待处理」可忽略）。
- **到手价、月度底价、价差 / 价差率、重点产品、渠道（京东 / 天猫 / 抖音 / 拼多多 / 苏宁）**。
- 「每日底价」已统一改称「月度底价」。
