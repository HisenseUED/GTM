# GtmPager 分页

路径：`components/gtm/gtm-pager.vue`；Figma：上一页 / `1/20` / 下一页。

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `page` | `number` | 当前页 |
| `pageSize` | `number` | 每页条数 |
| `total` | `number` | 总数 |

事件：`change(page)`。

## 视觉
- 居中的白色胶囊：圆角 20、阴影、内边距 4 / 12、元素间距 12；箭头可用 `text-2`、禁用 `border-3`；中间 `当前/总页`（14px）。

## 规则
- 总数不超过一页（`total <= pageSize`）时由页面决定不渲染（如 `v-if="total > PAGE_SIZE"`）。
- 查询 / 重置回到第 1 页；刷新保留页码。
