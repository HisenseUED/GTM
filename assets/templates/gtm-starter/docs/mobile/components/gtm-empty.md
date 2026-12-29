# GtmEmpty 空状态

路径：`components/gtm/gtm-empty.vue`。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `text` | `string` | `暂无数据` | 文案 |
| `compact` | `boolean` | `false` | 紧凑模式：插图缩小、不撑满高度（卡片 / 模块内嵌） |

## 规则
- 默认**撑满父容器高度**并垂直居中，所以父级要有高度；放进卡片 / 模块里用 `compact`。
- 一般不直接用，通过 [GtmState](./gtm-state.md) 的 `empty` 触发。
