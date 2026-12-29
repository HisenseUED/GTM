# 标签与涨跌值

均为 Figma tag 中号：内边距 2 8，12px / 行高 20，圆角 4，无描边。

## GtmLevelTag 预警等级
路径 `components/gtm/gtm-level-tag.vue`。

| `level` | 文案 | 文字 | 底 |
| --- | --- | --- | --- |
| `serious` | 严重 | `danger` | `danger-bg` |
| `urgent` | 紧急 | `warning` | `warning-bg` |
| `normal` | 一般 | `primary` | `primary-1` |
| `ok` | 正常 | `success-text` | `success-bg` |
| `null` | `emptyText`（默认 `--`） | `text-3` | 无 |

可选 `count`：显示为「严重 8」。

## GtmProcessTag 处理状态
路径 `components/gtm/gtm-process-tag.vue`。

| `status` | 文案 | 文字 | 底 |
| --- | --- | --- | --- |
| `pending` | 待处理 | `warning` | `warning-bg` |
| `processing` | 处理中 | `link` | `link-bg` |
| `processed` | 已处理 | `success-text` | `success-bg` |
| `ignored` | 已忽略 | `text-1` | `fill-2` |
| `null` | `--` | `text-3` | 无 |

## GtmTrendValue 涨跌着色数值
路径 `components/gtm/gtm-trend-value.vue`。
| 名称 | 说明 |
| --- | --- |
| `value` | 用于判断涨跌的数值 |
| `text` | 展示文案（已格式化） |
| `bold` | 加粗（如超出阈值） |

**上升（正数）红 `danger`，下降（负数）蓝 `link`，0 / 空值默认 `text-1`。**（国内涨红跌蓝，与金融习惯一致，不要改成绿色。）

## 规则
- 状态类信息用标签，不要用普通文字 + 颜色代替。
- 新增状态先在组件里加映射，不要在页面里手写底色。
