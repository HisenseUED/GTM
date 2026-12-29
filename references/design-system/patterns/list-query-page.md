# 列表查询页

筛选 → （AI 总结）→ 明细表格 → 分页 → 数据说明。我品价格巡检是标准样本，竞品价格监控、重点产品表现、竞品上新提醒同构。

## 结构
```
<gtm-page title desc note>
  <template #actions>  刷新 · 导出报告 · (页面特有)  </template>
  [页面特有说明条]                              ← 可选，如「状态判定」
  <xxx-filter>        内部是 GtmFilterBar + 筛选控件
  <gtm-ai-summary>    受 SHOW_AI_SUMMARY 控制
  <xxx-table>         内部是 GtmSection(marked) → GtmState → NDataTable → 分页
  <gtm-data-source page="…" />
  弹窗…
</gtm-page>
```

## 拆分约定
一个页面一个目录，固定三个文件 + 若干弹窗：

| 文件 | 职责 |
| --- | --- |
| `index.vue` | 页面编排：持有 `refreshing`、弹窗显隐，把数据 composable 的状态传给子组件，处理事件 |
| `xxx-filter.vue` | 筛选区：`v-model` 绑定**草稿筛选**；向上抛 `reset` / `query` |
| `xxx-table.vue` | 表格区块：只接收 `data / loading / error / pageNum / pageSize`，向上抛 `retry / page / page-size / 行操作` |
| `use-xxx.ts`（在 `shared/composables/gtm/`） | 数据：`filter`（草稿）、`submitted`（已提交）、`table`、`summary`、`dataSource` 等，见 [data-flow](./data-flow.md) |

## 筛选区
- 外壳用 [GtmFilterBar](../components/gtm-filter-bar.md)；筛选项内部用 [GtmMultiSelect](../components/gtm-multi-select.md)、[GtmPeriodSelect](../components/gtm-period-select.md)、Naive `NSelect`。
- **点击「查询」才更新全页**；「重置」回到默认并立刻查询。
- 有时间周期时给 `GtmFilterBar` 传 `period`，由它校验自定义区间。
- 筛选控件宽度由各页 `.field` 统一设定，同一筛选区内保持一致。
- 多选的「全部」用空数组表示；`allLabel` 写成「全渠道」「全部预警等级」这样的完整文案。

## 表格区块
详见 [table-section](./table-section.md)。要点：外层 `GtmSection title marked`，标题栏右侧放统计标签与「导出明细」，数据区包 `GtmState`，底部分页。

## 页面级交互
- 页面内的导出、证据链、处理等弹窗见 [overlays](./overlays.md)。
- 行操作用 [GtmRowActions](../components/gtm-row-actions.md)；处理成功后只重载表格（`@success="loadTable"`），不重载全页。
- 「问 AI」类动作统一走 `useGtmAsk().askAi(question)`，跳转到对话页携带问题。

## 检查清单
- [ ] 标题栏顺序：刷新 → 导出 → 特有按钮
- [ ] 筛选草稿与已提交分离，查询回到第 1 页
- [ ] 每个数据区都有 GtmState（加载 / 失败可重试 / 空）
- [ ] 表格符合 [表格规范](../components/table.md)，数值列右对齐
- [ ] 分页：共 N 条、条数选择、快速跳转
- [ ] 底部 GtmDataSource
- [ ] 返回页面时刷新（`onActivated`，首次进入跳过）
