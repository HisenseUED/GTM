# GTM 竞价策略助手 · PC 端页面模式

把已有页面里反复出现的结构提炼成模式，新增页面时先选模式、再组装 [组件](../components/README.md)。
可视化示例：画廊 `#/_gallery` 的「页面模式」一节（一个可交互的列表查询页，用真实组件 + 模拟数据）。

## 怎么选

| 要做的页面 | 用哪个模式 | 现有页面 |
| --- | --- | --- |
| 有筛选条件、明细表格、分页，通常还带 AI 总结与导出 | [列表查询页](./list-query-page.md) | 我品价格巡检、竞品价格监控、重点产品表现、竞品上新提醒 |
| 多个独立模块聚合在一页，共用一个筛选区 | [看板页](./dashboard-page.md) | 每日重点工作 |
| 只有一个列表（无筛选），带分页 | [简单列表页](./simple-list-page.md) | 历史对话 |

> 移动端页面模式见 [../mobile/patterns/README.md](../mobile/patterns/README.md)。数据流两端相同。

## 通用部分（每种页面都要遵守）

| 主题 | 文档 |
| --- | --- |
| 页面骨架、标题栏操作区顺序、页面内垂直排布 | [page-skeleton](./page-skeleton.md) |
| 筛选草稿 / 已提交、loading 包装、返回页面刷新、跨页携带筛选 | [data-flow](./data-flow.md) |
| 表格区块与分页 | [table-section](./table-section.md) |
| AI 总结块 | [ai-summary](./ai-summary.md) |
| 详情 / 表单 / 导出弹窗 | [overlays](./overlays.md) |

## 已发现的重复实现（建议后续抽取，不在本批改动）

- **分页**：`inspection-table`、`competitor-monitor`、`launch-table`、`history` 各写了一份相同的 `n-pagination` + `.pager`。建议抽成 `GtmPager`。
- **页面样板**：每个 `index.vue` 都重复 `refreshing` / `run()` / `isFirstEnter` + `onActivated` / `handleRefresh`。建议抽成一个组合函数（如 `useGtmPageRefresh`）。
- **标题栏「导出」按钮**：图标（`export.png`）和样式在各页重复。
- 抽取之前，**新页面请照本目录写法保持一致**，方便日后一次替换。
