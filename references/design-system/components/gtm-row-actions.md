# GtmRowActions 预警行操作

路径：`components/gtm/gtm-row-actions.vue`。表格「操作」列：详情 / 处理 / 忽略。

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `status` | `ProcessStatus \| null` | 处理状态 |
| `ignoring` | `boolean` | 忽略请求中 |

事件：`detail`、`process`、`ignore`。

## 可用性
| `status` | 详情 | 处理 | 忽略 |
| --- | --- | --- | --- |
| `pending` 待处理 | ✓ | ✓ | ✓（带确认） |
| `processing` 处理中 | ✓ | ✓ | 禁用 |
| `processed` / `ignored` / `null` | ✓ | 禁用 | 禁用（已忽略显示文字「已忽略」） |

后端状态机仅放开「待处理 → 已忽略」，其余状态返回 409，所以只有 `pending` 可忽略。

## 视觉
- 文字按钮：主色（详情 / 处理）、危险色（忽略）。禁用态用浅色 `primary-disabled` / `danger-border-light`，不叠加默认半透明（`opacityDisabled: '1'`）。
- 同样的「红色文字按钮」主题也用在 `base-price-modal` 的删除按钮；如再出现第三处，抽到 `use-gtm-theme.ts`。
