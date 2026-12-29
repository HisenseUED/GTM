# GtmTable 横滑表格

路径：`components/gtm/gtm-table.vue`；Figma 移动端-表格。明细表格统一用它。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `columns` | `IMobileColumn[]` | 必填 | `{ key, title, width, tip? }`；`width` 为 px；`tip` 会在表头加问号，点击弹出说明气泡 |
| `rows` | `T[]` | 必填 | 行数据 |
| `rowKey` | `(row) => string` | 必填 | 行 key |
| `rowClass` | `(row) => string` | —— | 行样式 |
| `spans` | `Record<string, number[]>` | —— | 按列的 rowSpan（`0` 表示被合并），用于型号 / 渠道合并 |
| `clickable` | `boolean` | `false` | 行可点击（点击弹出操作菜单等） |
| `stickyFirst` | `boolean` | `true` | 首列吸左（横滑时维度列始终可见） |

事件：`row-click(row)`。插槽：以列 `key` 命名的单元格插槽 `#key="{ row }"`；无插槽时空值显示 `--`。

## 视觉
- 外框 1px `border-2`、圆角 8，横向滚动。
- 单元格：14px / 行高 22 / 内边距 7 16（行高 36）；**只有横向分割线**（`border-2`），最后一行无线。
- **表头：`fill-2` 灰底、14px 加粗、text-1**（首列吸左时底色不透明，滚动内容不会透出）。
- 单元格不换行。数值涨跌通过插槽着色：**红升蓝降**（`danger` / `link`）。

## 规则
- 其他表格（对话数据结果 `result-table`、回答里的 Markdown 表格、文件库预览）表头也是 `fill-2`，保持一致。
- 底部分页用 [GtmPager](./gtm-pager.md)，每页 10 条，本地分页或接口分页均可。
- 等级 / 状态单元格用 [GtmTags](./gtm-tags.md)。
