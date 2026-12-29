# GtmSearchBar 搜索栏

路径：`components/gtm/gtm-search-bar.vue`；Figma search-bar。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `v-model` | `string` | 必填 | 关键字 |
| `placeholder` | `string` | `请输入` | 占位文案 |
| `plain` | `boolean` | `false` | 无外层白底，输入框本身为白色（用于灰底页面） |

## 视觉
- 默认：白底外层，内边距 6 / 16；输入胶囊 `fill-2` 底、圆角 16、内边距 6 / 12、图标与文字间距 8；14px，占位 `text-3`。
- `plain`：外层透明、无内边距，输入胶囊改为白色。
