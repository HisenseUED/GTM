# GtmAiSummary AI 总结

路径：`components/gtm/gtm-ai-summary.vue`；Figma embedded-panel 129:40725。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | 必填 | 面板标题 |
| `summary` | `IAiSummary \| null` | 必填 | `{ generatedAt, cards, suggestions, followUps }` |
| `loading` | `boolean` | 必填 | 加载中 |
| `error` | `string` | `''` | 失败信息 |
| `actionTitle` | `string` | `''` | 行动建议卡片标题（如「GTM决策」）；传入后建议按「标题 + 说明」展示 |

事件：`regenerate`（失败态重试）、`ask(question)`（点追问，页面用 `useGtmAsk().askAi` 发起对话）。

## 行为
- 面板底色为浅蓝紫渐变；标题行 AI 图标 + 标题，下一行「基于当前筛选条件生成 · 时间」。
- **风险卡片默认收起为 2 行**，点「展开详情」看全文与要点。「GTM决策」卡片收起时显示「立即处理 · 重点核查 · 策略调整 · 长期优化」，展开后看各条细则。
- 下方「我可以继续帮你」追问芯片，底部灰字「内容由AI生成」。
- 无卡片也无建议时显示「数据不足」空态。

## 规则
- 位置：筛选条之后、明细 / 模块之前；受 `SHOW_AI_SUMMARY` 控制，用 `v-if`。
- 总结基于**已提交筛选**生成；查询后重新生成。
- 内部已包 GtmState，页面不要再包。
- 没有「重新生成」按钮（已删除）。
