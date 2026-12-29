# AI 总结块

[GtmAiSummary](../components/README.md)（`components/gtm/gtm-ai-summary.vue`）：结构化风险卡片 + 行动建议 + 追问 + 重新生成。

## 位置
- 列表查询页：筛选区之后、表格之前。
- 看板页：筛选区之后、各模块之前（标题「工作总览」）。
- 受 `SHOW_AI_SUMMARY` 控制，用 `v-if`。

## Props / 事件
| 名称 | 说明 |
| --- | --- |
| `title` | 标题，如「我品价格巡检智能总结」 |
| `summary` | 总结数据；`null` 或既无卡片也无建议时显示「数据不足」空状态 |
| `loading` / `error` | 来自 `useAsyncData` |
| 事件 `regenerate` | 重新生成（失败态的重试也走它） |
| 事件 `ask(question)` | 点击追问，交给 `askAi` 跳到对话页 |

## 规则
- 标题行：AI 图标 16×16 + 标题 + 「基于当前筛选条件生成 · 时间」。
- 总结**基于已提交筛选**生成；点「查询」后重新生成。
- 内部卡片、建议、追问纵向间距 12（Figma embedded-panel）。
- 内部已包 GtmState，页面不要再包一层。
