# 表格（Naive DataTable + GtmSorterIcon）

主题与样式：`hooks/use-gtm-theme.ts` 的 `DataTable` 覆盖 + `styles/global.less` 的 `.n-data-table` 规则；排序图标：`components/gtm/gtm-sorter-icon.vue`。问答里的 Markdown 表格同一规范（`shared/components/MarkdownContent`）。

## 单行表格（无合并单元格）
- 外框 1px `border-2`，圆角 4；表头底色 `fill-1`，14px 加粗，文字 text-1。
- 单元格上下 9、左右 12，行高 22，整行高 40；文字 14px text-1。
- **只有横向分割线**（`fill-2`），**没有竖向分割线**：`:single-line="true"`。
- 行悬停整行 `fill-1`，**不透明**（固定列叠在滚动内容上时不能透字）。
- 数值列右对齐、等宽数字（`tabular-nums`）。

## 有合并单元格的表格
如「我品价格巡检明细」：在上面基础上**需要竖向分割线**，`:single-line="false"`，其余相同。

## 排序图标
- 可排序列统一用上下两个实心小三角 `GtmSorterIcon`，未选中 `text-3`，选中方向用主色。
- 通过**列的** `renderSorterIcon` 挂载（不是表格级属性）。

```ts
function renderSorterIcon({ order }: { order: 'ascend' | 'descend' | false }) {
  return h(GtmSorterIcon, { order });
}
const columns = [{ title: '价格', key: 'price', align: 'right', sorter: 'default', renderSorterIcon }];
```
参考：`views/gtm/key-model/key-model-table.vue` 的 `withSorterIcon`。

## 配套
- 表格上方的筛选用 [GtmFilterBar](./gtm-filter-bar.md)；数据区外包 [GtmState](./gtm-state.md)；涨跌数值用 [GtmTrendValue](./tags.md)；行操作用 [GtmRowActions](./gtm-row-actions.md)。
