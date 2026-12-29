# 按钮

基于 Naive `NButton`，样式来自 `hooks/use-gtm-theme.ts` 的 `BUTTON_OVERRIDES`（全局生效；`Dialog` 内部按钮不继承，需显式传入）。

| 类型 | 写法 | 视觉 |
| --- | --- | --- |
| 主要 | `type="primary"` | 主色底，白字 |
| 次要（默认） | 不加 type | `fill-1` 底 + 1px `border-3` 描边 + `text-2` 文字（如「导出」「重置」） |
| 线框 | `type="primary" ghost` | 主色边框 + 主色文字，透明底；数量用**全角括号**「（8）」，不用角标 |
| 危险 | `type="error"` | 危险色，如删除确认的「确定」 |
| 文字按钮 | `text` | 表格行操作，见 [GtmRowActions](./gtm-row-actions.md) |
| 分段 / 胶囊 | —— | 规范有，组件缺（见 README「待补」） |

## 规则
- 弹窗里只有确认型操作时，只保留主操作（如竞品百科只保留「AI追问」，不放「关闭」）。
- 按钮顺序：「取消」在左，「确定」/ 主操作在右。
- 禁用、加载用 Naive 原生属性（`disabled` / `loading`），不要自己改样式。
- **按钮高度**：Figma「中」号为 32，但全局主题（`use-gtm-theme.ts` 的 `BUTTON_OVERRIDES`）未设置 `heightMedium`，所有按钮（页面、弹窗、删除确认）实际都是 Naive 默认的 34，保持一致。不要在某个组件里单独改高度；要统一到 32 只改全局主题。
