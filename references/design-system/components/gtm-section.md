# GtmSection 模块容器

路径：`components/gtm/gtm-section.vue`。页面内一个业务模块：标题 + 提示 + 右侧扩展区 + 内容。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | `''` | 模块标题；为空时不渲染标题行 |
| `desc` | `string` | `''` | 标题右侧提示文本 |
| `bordered` | `boolean` | `false` | 卡片边框 |
| `filled` | `boolean` | `false` | 灰底卡片，自带标题强调条（每日重点工作模块） |
| `marked` | `boolean` | `false` | 仅显示标题前强调条，不带灰底 |

插槽：默认（内容）、`extra`（标题行右侧，放按钮 / 切换）。

## 规则
- `filled`、`marked` 对应 Figma「PC端/重点工作/标题」；其余模块用默认或 `bordered`。
- 模块内数据区仍需外包 [GtmState](./gtm-state.md)。
