# GtmExpandMore 展开更多

路径：`components/gtm/gtm-expand-more.vue`。列表底部的「展开更多 / 收起」。

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `hasMore` | `boolean` | 还有更多：显示「展开更多 ▾」 |
| `canCollapse` | `boolean` | 已全部展开：显示「收起 ▴」 |

事件：`expand`、`collapse`。`hasMore` 与 `canCollapse` 都为 `false` 时不渲染。配合 `composables/use-expand-list.ts` 使用。
