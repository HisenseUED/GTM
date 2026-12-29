# GTM 竞价策略助手 · PC 端组件规范

PC 端（`packages/web`）可复用组件与样式规范。移动端见 [../mobile/README.md](../mobile/README.md)。

- **看效果**：以 demo 模式运行或构建后，访问 `#/_gallery`（构建产物预览：`/gtm/#/_gallery`；开发：`cd packages/web && npx vite --mode demo`）。画廊用真实组件渲染各状态，仅 demo 模式注册路由。
- **看规则**：本目录。一个组件一个文件，画廊每个演示块底部标明对应文件。
- **来源**：设计稿结论来自 Figma 与评审反馈；GTM 评审规则已按组件拆入各文档。

> 做新页面时，先看 [页面模式](../patterns/README.md)（列表查询页 / 看板页 / 简单列表页 + 数据流、表格区块、弹窗等通用部分），再回来按组件组装。

## 约定（新增页面前必读）

1. **颜色一律用 token**。样式里用 `@gtm-*`，JS 里用 `GTM_COLORS`，不写十六进制色值。详见 [tokens.md](./tokens.md)。
2. **先找现成组件**，再考虑新写。下表覆盖了常见场景；表里没有的，才在 `components/gtm/` 新增 `gtm-*.vue`。
3. **新增 / 修改组件要同步三处**：组件本身、本目录对应文档、画廊演示。
4. 改 token：改 `shared/src/styles/gtm-tokens.less`，然后 `npm run gen:tokens`。`npm run check:tokens` 可检查是否同步。
5. 图标统一用 Arco（`@arco-design/web-vue/es/icon`），个别沿用 `@vicons/carbon` 的不要新增。

## 组件索引

| 场景 | 组件 / 规范 | 路径 | 文档 |
| --- | --- | --- | --- |
| 页面骨架 | GtmPage | `components/gtm/gtm-page.vue` | [gtm-page](./gtm-page.md) |
| 页面内模块容器 | GtmSection | `components/gtm/gtm-section.vue` | [gtm-section](./gtm-section.md) |
| 加载 / 失败 / 空 / 内容 | GtmState | `components/gtm/gtm-state.vue` | [gtm-state](./gtm-state.md) |
| 空状态 | GtmEmpty | `components/gtm/gtm-empty.vue` | [gtm-empty](./gtm-empty.md) |
| 全局提示 | GtmAlert | `components/gtm/gtm-alert.vue` | [gtm-alert](./gtm-alert.md) |
| 表格、排序图标 | Naive DataTable + GtmSorterIcon | `hooks/use-gtm-theme.ts` | [table](./table.md) |
| 预警等级 / 处理状态标签、涨跌值 | GtmLevelTag / GtmProcessTag / GtmTrendValue | `components/gtm/` | [tags](./tags.md) |
| 预警行操作 | GtmRowActions | `components/gtm/gtm-row-actions.vue` | [gtm-row-actions](./gtm-row-actions.md) |
| 图表 | GtmEchart | `components/gtm/gtm-echart.vue` | [gtm-echart](./gtm-echart.md) |
| 数据来源说明 | GtmDataSource | `components/gtm/gtm-data-source.vue` | [gtm-data-source](./gtm-data-source.md) |
| 按钮 | Naive Button + 全局主题 | `hooks/use-gtm-theme.ts` | [buttons](./buttons.md) |
| 刷新 | GtmRefreshButton | `components/gtm/gtm-refresh-button.vue` | [gtm-refresh-button](./gtm-refresh-button.md) |
| 多选筛选 | GtmMultiSelect | `components/gtm/gtm-multi-select.vue` | [gtm-multi-select](./gtm-multi-select.md) |
| 时间周期 | GtmPeriodSelect | `components/gtm/gtm-period-select.vue` | [gtm-period-select](./gtm-period-select.md) |
| 筛选区 | GtmFilterBar | `components/gtm/gtm-filter-bar.vue` | [gtm-filter-bar](./gtm-filter-bar.md) |
| 弹窗外壳（含 400 宽消息型 `xs`） | GtmModal | `components/gtm/gtm-modal.vue` | [gtm-modal](./gtm-modal.md) |
| 删除确认 | useGtmDeleteConfirm | `hooks/use-gtm-delete-confirm.ts` | [delete-confirm](./delete-confirm.md) |
| 设计 token | gtm-tokens.less | `shared/src/styles/gtm-tokens.less` | [tokens](./tokens.md) |

## 规范有、组件缺（待补）

- **分段按钮 / 胶囊切换**（如周 / 月）：灰底胶囊容器（fill-2），选中项白底 + text-1，未选中 text-2。目前没有对应组件，各页面自行实现。建议抽成 `GtmSegmented`。

## 暂未纳入的业务块

下列组件只被 1 个页面使用，更像业务块，不进通用规范：`gtm-evidence-trend`、`gtm-file-icon`、`gtm-follow-up-card`、`gtm-price-detail-modal`、`gtm-price-evidence-detail`。被复用到第二个页面时再补文档。
`gtm-ai-summary`、`gtm-export-modal`、`gtm-evidence-modal`、`gtm-process-modal`、`gtm-manage-products-modal`、`gtm-launch-encyclopedia(-modal)`、`gtm-quote-chip`、`gtm-shop-link`、`gtm-logo` 同样暂未单独成文。

## 后续

- 移动端规范已在 [docs/mobile](../mobile/README.md)；PC / 移动端重复实现的组件（alert、empty、echart、ai-summary、data-source 等）已在两边文档里标注差异，是否抽到 `shared` 另行评估。
- `views/gtm/chat/data-result/ads-tokens.less` 里独立的 `--ads-*` 变量与 GTM token 大量重复，待评估合并。

## 文档模板

新增组件文档时复制下面的结构：

```md
# GtmXxx 组件名
一句话说明用途。
- 路径 / Figma 来源
## 何时用 / 何时不用
## Props / 事件 / 插槽（表格）
## 状态与变体
## 规则（Do / Don't）
## 示例代码
```
