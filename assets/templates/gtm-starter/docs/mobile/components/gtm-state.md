# GtmState 加载状态容器

路径：`components/gtm/gtm-state.vue`。所有模块级数据区（表格、图表、卡片）都包一层。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `loading` | `boolean` | 必填 | 加载中 |
| `error` | `string` | `''` | 非空即失败态 |
| `errorText` | `string` | `''` | 自定义失败文案，默认 `GTM_TIPS.loadFailed` |
| `empty` | `boolean` | `false` | 无数据 |
| `emptyText` | `string` | `''` | 空状态文案 |

事件：`retry`（失败态的「重试」）。

## 渲染优先级
失败 > 空（且非 loading）> 内容；加载中时在内容上叠加遮罩 + 20px 主色 loading。失败态图标为橙色 `warning-o`。

## 规则
- 失败文案用 `GTM_TIPS`，不要各页自写；失败态应接 `@retry`。
- 空状态由 [GtmEmpty](./gtm-empty.md) 渲染。
