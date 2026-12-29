# GtmTags 标签

路径：`components/gtm/gtm-tags.vue`。预警等级与处理状态两种标签，12px / 行高 20 / 内边距 0 6 / 圆角 4。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `kind` | `'level' \| 'status'` | 必填 | 标签类型 |
| `level` | `WarnLevel \| null` | `null` | `kind=level` 时的等级 |
| `status` | `ProcessStatus \| null` | `null` | `kind=status` 时的状态 |
| `emptyText` | `string` | `--` | 无等级时文案 |

| 等级 | 文字 / 底 |
| --- | --- |
| 严重 `serious` | `danger` / `danger-bg` |
| 紧急 `urgent` | `warning` / `warning-bg` |
| 一般 `normal` | `primary` / `primary-1`（移动端为 primary-5 体系） |
| 正常 `ok` | `success-text` / `success-bg` |

处理状态：待处理（橙）/ 处理中（蓝）/ 已处理（绿）/ 已忽略（灰）；无值显示 `--`（`text-3`）。文案来自 `WARN_LEVEL_MAP`、`PROCESS_STATUS_MAP`。
