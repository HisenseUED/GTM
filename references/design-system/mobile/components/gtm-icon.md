# GtmIcon 图标

路径：`components/gtm/gtm-icon.vue`。内置矢量图标（路径来源 Ant Design icons / Carbon / Lucide，与 PC 和 Figma 同源），颜色跟随 `currentColor`。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `name` | `GtmIconName` | —— | 内置图标名 |
| `src` | `string` | —— | 位图图标地址（优先于 `name`） |
| `size` | `number` | —— | 尺寸 px |

内置图标：`contacts`、`monitor`、`add`、`menu`、`new-chat`、`download`、`refresh`、`renew`、`search`、`sidebar`、`chevron-down`、`chevron-right`、`expand`、`collapse`、`send`、`plus`、`image`、`link`、`file-text`、`folder`。

## 规则
- **同一语义只用一个图标**：所有「下载」都是 `name="download"`（顶栏、明细导出、对话数据块工具栏），不要再用 Arco `IconDownload`。
- 常用尺寸 20（工具栏 / 导航），列表项 18。
- 新增图标：在 `GLYPHS` 里加路径并补进 `GtmIconName`。
