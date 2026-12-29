# 按钮

移动端按钮分三类：Vant 按钮（弹窗底部胶囊）、管理重点产品按钮、导出明细图标按钮。

## GtmAddModelButton
路径：`components/gtm/gtm-add-model-button.vue`；Figma 132:42428。「管理重点产品」通栏线框按钮，每日重点工作与重点产品表现共用。

- 通栏、高 36、圆角 18、0.5px 主色（primary-5）描边、14px 主色文字、透明底；按下态浅主色底。
- 事件 `click`。
- 与上下的间距由页面决定：重点产品表现页上方 8（筛选条下内边距）、下方 16。

## GtmExportButton
路径：`components/gtm/gtm-export-button.vue`。明细区块标题右侧的下载图标按钮，放在 [GtmSection](./gtm-section.md) 的 `extra` 插槽。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `disabled` | `boolean` | `false` | 无数据，图标灰掉 |
| `loading` | `boolean` | `false` | 导出中，防重复点击 |

- 32 点击区域、20px `gtm-icon download`（与顶栏同一个图标）、`text-1`，禁用 `text-4`。
- 点击事件直接用 `@click`（原生事件透传）。
- 导出规则：导出**所选筛选范围内的全部明细**（不受分页影响）；无数据提示「无数据」，超过上限（`EXPORT_MAX_ROWS`）提示缩小范围；成功提示「已导出 N 条明细」。文件：重点产品表现 / 竞品上新为 CSV，竞品价格监控、我品价格巡检为 xlsx（巡检含「修改前」「修改后」两个 Sheet）。
- 列与格式化复用 shared：`buildKeyModelDetailTable`、`buildLaunchDetailTable`、`buildCompetitorExportSheet`、`buildInspectionExportSheets`。完整流程见 [页面模式·弹层与流程](../patterns/sheets-and-flows.md#明细导出)。

## 底部弹窗按钮
Vant `van-button round block type="primary"`（胶囊 44 高），放在 [GtmSheet](./gtm-sheet.md) 的 `footer` 插槽。
