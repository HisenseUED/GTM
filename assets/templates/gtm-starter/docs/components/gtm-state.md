# GtmState 加载状态容器

路径：`components/gtm/gtm-state.vue`。所有模块级数据区（表格、图表、卡片）都应包一层。

## Props
| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `loading` | `boolean` | 必填 | 加载中 |
| `error` | `string` | `''` | 非空即为失败态 |
| `errorText` | `string` | `''` | 自定义失败文案，默认「数据加载失败，请刷新重试」 |
| `empty` | `boolean` | `false` | 无数据 |
| `emptyText` | `string` | `''` | 空状态文案 |
| `emptySize` | `'small' \| 'large'` | `small` | 空状态规格 |

事件：`retry`（失败态里的「重试」按钮）。

## 渲染优先级
失败 > 空（且非 loading）> 内容。加载中时内容仍占位，上面覆盖白色 60% 遮罩 + 小号 Spin（遮罩不包裹内容，避免污染内部原生按钮）。

## 规则
- 失败文案统一用 `GTM_TIPS`（`shared/constants/gtm.ts`），不要各页自己写。
- 失败态应提供 `@retry`，让用户可以重试。

```vue
<gtm-state :loading="loading" :error="error" :empty="!rows.length" @retry="load">
  <n-data-table :columns="columns" :data="rows" />
</gtm-state>
```
