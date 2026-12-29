# GtmNavBar 顶栏

路径：`components/gtm/gtm-nav-bar.vue`；Figma 移动端/菜单栏。由 `layouts/gtm-layout` 统一渲染，**业务页面不直接使用**。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `title` | `string` | 必填 | 标题 |
| `subtitle` | `string` | `''` | 标题下的浅色小字（功能页展示数据更新时间） |
| `mode` | `'chat' \| 'tools' \| 'none'` | `none` | 右侧操作：`chat` 新对话；`tools` 导出 + 刷新；`none` 无 |
| `canExport` | `boolean` | `false` | `tools` 模式下是否显示下载图标 |
| `refreshing` | `boolean` | `false` | 刷新图标旋转 |

事件：`menu`、`new-chat`、`export`、`refresh`。

## 规则
- 左侧是毛玻璃圆形菜单按钮，右侧操作区是同一个白色胶囊内的「下载 | 刷新」。
- 图标全部来自 `gtm-icon`（menu / new-chat / download / refresh），20px。
- 页面通过 `useGtmPageActions({ refresh, export })` 注册顶栏的刷新 / 导出处理；不注册 `export` 则不显示下载图标。
