# GtmEmpty 空状态

路径：`components/gtm/gtm-empty.vue`；Figma 117:72394 / 99:51929。基于 `n-empty` 改造。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `size` | `'small' \| 'large'` | `small` | 规格 |
| `description` | `string` | `暂无数据` | 文案 |

## 规则
- **small**：48px 灰色图标 + text-4 文案，用于图表 / 表格 / 列表。
- **large**：140×142 插画 + text-3 文案，用于工作总览等大面板。
- 一般不直接使用，而是通过 [GtmState](./gtm-state.md) 的 `empty` 触发。

```vue
<gtm-empty size="large" description="暂无重点产品" />
```
