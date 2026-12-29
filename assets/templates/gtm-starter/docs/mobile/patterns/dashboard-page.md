# 看板页（移动端）

多个相互独立的模块聚合在一页，共用一个筛选条。样本：每日重点工作。

## 结构
`GtmSubBar`（固定）→ 滚动区：`GtmAiSummary`（工作总览）→ 核心指标 → 违规概览（图表）→ 重点产品销额·销量·均价 → 我品价格预警 → 竞品调价提醒 → 竞品上新提醒 → `GtmDataSource`。

## 模块约定
- 每个模块一个组件（`daily-*.vue`），**自己持有 `GtmSection` + `GtmState`**，页面只传 `data / loading / error / periodLabel`。
- 每个模块**各自重试**（`@retry` 只重载该模块的接口），一个接口失败不拖垮整页。
- 标题行右侧放「查看全部 ›」跳转到对应的列表查询页，可携带筛选（写入 store 的 pending 筛选，目标页一次性消费，见 data-flow）。
- 模块内的列表（预警、调价、上新）展示前几条，用 [GtmExpandMore](../components/gtm-expand-more.md) 展开更多。
- 指标 / 图表模块：数值 24px / 行高 34 / `text-strong`；图表走 [GtmEchart](../components/gtm-echart.md)，配色见该文档。
- 「管理重点产品」按钮放在对应模块里（`GtmAddModelButton`）。

## 数据
一个 composable（`use-daily-work`）里每个模块一个 `useAsyncData`，共用 `filter / submitted`；`loadAll` 并发拉取，`reloadXxx` 供单模块重载（如处理成功后只重载价格预警）。
