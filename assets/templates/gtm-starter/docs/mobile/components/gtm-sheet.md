# GtmSheet 底部弹窗（含周期 / 筛选 / 滚轮）

路径：`components/gtm/gtm-sheet.vue`；Figma 移动端底部弹窗公共样式。基于 `van-popup position="bottom"`。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `v-model:show` | `boolean` | 必填 | 显隐 |
| `title` | `string` | 必填 | 标题 |
| `height` | `string` | `80vh` | 最大高度 |
| `flush` | `boolean` | `false` | 内容区去左右内边距（如左右分栏） |
| `gray` | `boolean` | `false` | 内容区与底部按钮区灰底（白色卡片浮于其上，标题栏仍白） |
| `showBack` | `boolean` | `false` | 标题栏左侧显示返回（弹窗内切到子视图，不叠层） |

插槽：默认（内容）、`footer`（底部按钮）。事件：`update:show`、`back`。

## 视觉
- 顶部圆角；标题栏高 46，居中标题 16px / 500；右上角关闭为 22px 的 `fill-2` 圆形按钮；返回箭头在左。
- 内容区内边距 8 / 16 / 0，可滚动；有 `footer` 时底部为胶囊主按钮（44 高）。
- 类名 `gtm-sheet-footer` 用于全局样式。

## 派生弹窗
| 组件 | 用途 | 关键 Props / 事件 |
| --- | --- | --- |
| `GtmPeriodSheet` | 时间周期：快捷周期 + 自定义区间（闭区间，最长 366 天，不能选未来） | `modelValue: IPeriodValue`、`quick`（false 时仅自定义）、`rangeMin/Max`；`confirm(IPeriodValue)` |
| `GtmFilterSheet` | 筛选：左侧分组导航 + 右侧单选 / 多选，草稿编辑，确定回传 | `value: FilterDraft`、`buildSections(draft) => IFilterSection[]`；`confirm / reset / change / search / action` |
| `GtmOptionWheelSheet` | 单列滚轮选择（如上市时间） | `title`、`options: {label,value}[]`、`modelValue`；`confirm(value)` |
| `GtmExportSheet` | 导出报告（PDF / Word + 报告名） | `moduleName`、`moduleKey`、`filter`（已提交筛选） |

`IFilterSection`：`key / title / options / multiple / max / searchable / popup / loading / actionLabel / resets`。分组由页面按草稿动态计算（如品类 → 品类细分联动，用 `resets` 清依赖项）。

## 规则
- 弹窗内的二级选择（选项列表）在**当前弹窗内切换视图**（`showBack`），不叠加第二层弹窗；子视图中隐藏底部「重置 / 确定」。
- 确认后由页面更新**已提交筛选**并查询。
