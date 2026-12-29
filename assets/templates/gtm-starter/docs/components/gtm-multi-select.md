# GtmMultiSelect 多选筛选下拉

路径：`components/gtm/gtm-multi-select.vue`。每日重点工作 / 我品价格巡检 / 竞品价格监控 / 竞品上新提醒 / 重点产品表现共用。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string[]` | 必填 | 已选值；**空数组表示「全部」** |
| `options` | `IOption[]` | 必填 | 候选项（不含「全部」） |
| `allLabel` | `string` | `''` | 「全部」项文案，如「全渠道」；为空时不提供全部项，未选时展示 `placeholder` |
| `placeholder` | `string` | `请选择` | 未选占位 |
| `ariaLabel` | `string` | `''` | 无障碍名称 |
| `searchable` | `boolean` | `false` | 面板顶部搜索框 |
| `remote` | `boolean` | `false` | 远程搜索：关键字通过 `search` 事件交给页面；面板打开时也触发一次 `search('')` |
| `searchPlaceholder` | `string` | `输入关键字搜索` | |
| `loading` | `boolean` | `false` | 远程加载中 |
| `max` | `number` | `0` | 最多可选数量（0 不限，如竞品型号最多 5 个） |
| `disabled` | `boolean` | `false` | |

事件：`update:modelValue`、`search`。

## 规则
- 外框 1px `border-2`（与输入框 / 选择器统一），悬停 / 聚焦沿用主题色。
- 关闭面板时清空搜索关键字。
- 选择数量超过 `max` 时提示「最多选择 N 个」，不接受本次选择。
