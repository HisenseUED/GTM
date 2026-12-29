# GtmPeriodSelect 时间周期

路径：`components/gtm/gtm-period-select.vue`。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `IPeriodValue` | 必填 | `{ type, range }`；`type` ∈ 今日 `today` / 昨日 `yesterday` / 近7天 `last7` / 近30天 `last30` / 自定义 `custom`；仅自定义时 `range` 为 `[开始, 结束]` 时间戳 |
| `placeholder` | `string` | `时间周期` | 无障碍名称 |
| `disabled` | `boolean` | `false` | |

## 规则
- 自定义区间为闭区间，**最长 366 天**，超出提示并拒绝；**不能选未来日期**。
- 自定义且未选区间时，日期框标红（禁用时不标红）；提交前由 [GtmFilterBar](./gtm-filter-bar.md) 的 `period` 校验并拦截。
- 切换为非自定义类型时清空 `range`。
