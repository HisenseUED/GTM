# GtmPopoverMenu 浮窗菜单

路径：`components/gtm/gtm-popover-menu.vue`。基于 `van-popover`，点击触发元素后在其下方弹出。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `v-model:show` | `boolean` | `false` | 显隐 |
| `actions` | `{ text, disabled?, key? }[]` | 必填 | 选项 |
| `placement` | `'bottom' \| 'bottom-start' \| 'bottom-end' \| 'top…'` | `bottom-end` | 位置 |

事件：`select(action)`。默认插槽为触发元素。

## 视觉与规则
- 选项文字居左、**无分割线**，可置灰；无箭头，偏移 `[0, -2]`。
- 用于对话数据结果块的下载（CSV / Excel / PNG）。需要多级选择或较多选项时改用 [GtmSheet](./gtm-sheet.md)。
