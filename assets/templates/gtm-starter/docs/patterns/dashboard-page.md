# 看板页

多个相互独立的数据模块聚合在一页，共用一个筛选区。样本：每日重点工作。

## 结构
```
<gtm-page title desc note>
  <template #actions> 刷新 · 导出报告 </template>
  <daily-filter>                         ← GtmFilterBar（品类 / 渠道 / 时间周期）
  <gtm-ai-summary title="工作总览">      ← 看板的 AI 总览放在最前
  <core-metrics>                         ← 核心指标
  <violation-overview>                   ← 图表模块
  <key-products> / <price-warning-section> / <competitor-adjust-section> / <new-product-section>
  <gtm-data-source page="daily" />
  弹窗…
</gtm-page>
```

## 模块（section）约定
- 每个模块是一个独立组件，**自己持有 GtmSection + GtmState**，页面只传 `data / loading / error`。
- 模块容器用 `GtmSection filled`（灰底卡片，自带标题强调条）或 `marked`。
- 模块**各自重试**：`@retry` 只重载该模块的接口，不影响其他模块（一个接口失败不能拖垮整页）。
- 模块标题栏右侧放「查看全部」类跳转（`view-all-button`），跳转到对应的列表查询页，并可携带筛选：
  先写入 store（如 `setPendingInspectionFilter`），目标页 `init` / `onActivated` 里 `consumePending…` 一次性消费。
- 模块之间纵向间距 16（页面主体 gap）。

## 数据
- 一个 composable（`use-daily-work`）里每个模块一个 `useAsyncData`，共用 `filter` / `submitted`。
- `loadAll` 并发拉所有模块；`reloadXxx` 供单模块重载（如处理成功后只重载价格预警）。
- 查询 / 重置 / 刷新的写法同 [data-flow](./data-flow.md)。

## 新增一个模块
1. 在 `views/gtm/<page>/` 新建 `xxx-section.vue`，props 固定为 `data / loading / error`（可选 `periodLabel`），事件至少有 `retry`。
2. 在数据 composable 里加一个 `useAsyncData`，纳入 `loadAll`。
3. 在 `index.vue` 里按业务优先级插入，并接上 `@retry`。
4. 受功能开关控制的模块用 `v-if="SHOW_XXX"`。
