# GTM 竞价策略助手 · 移动端页面模式

把移动端功能页里反复出现的结构提炼成模式，新增页面时先选模式、再组装 [组件](../README.md)。PC 端模式见 [../../patterns/README.md](../../patterns/README.md)；**数据流（筛选草稿 / 已提交、loading 包装、返回刷新）两端完全相同**，见 [data-flow](./data-flow.md)。

## 怎么选

| 要做的页面 | 模式 | 现有页面 |
| --- | --- | --- |
| 筛选 + 明细表格 + 分页（常带 AI 总结与导出） | [列表查询页](./list-query-page.md) | 我品价格巡检、竞品价格监控、重点产品表现、竞品上新提醒 |
| 多个独立模块聚合、共用筛选 | [看板页](./dashboard-page.md) | 每日重点工作 |

## 通用部分

| 主题 | 文档 |
| --- | --- |
| 布局、顶栏、固定筛选条、下拉刷新、页面骨架与间距 | [page-skeleton](./page-skeleton.md) |
| 筛选 / 周期 / 刷新 / 返回的数据流 | [data-flow](./data-flow.md) |
| 底部弹窗、整页弹层、导出（明细 / 报告）、删除确认 | [sheets-and-flows](./sheets-and-flows.md) |

## 已发现的重复实现（建议后续抽取）

- 每个 `index.vue` 都重复 `refreshing` / `run` / `isFirstEnter` + `onActivated` / `handleRefresh` 样板（PC 同样重复），建议抽成 `useGtmPageRefresh`（两端共用）。
- 各页 `.page / .scroll / .body` 三段样式完全相同，可抽成 `GtmPageShell`。
- 抽取之前，**新页面照本目录写法保持一致**，方便日后一次替换。
