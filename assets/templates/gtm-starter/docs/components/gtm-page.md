# GtmPage 二级页面骨架

路径：`components/gtm/gtm-page.vue`。每个侧栏二级页面的最外层。

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `title` | `string`（必填） | 页面标题 |
| `desc` | `string` | 标题下描述 / 提示 |
| `note` | `string` | 数据更新备注：标题右侧灰色框，hover 显示向下图标，点击滚动到页面底部「数据更新时间」（`[data-gtm-data-source]`） |

插槽：默认（主体）、`actions`（右上角操作，如 [刷新](./gtm-refresh-button.md)）、`title-extra`（标题右侧）、`header-bottom`（描述下方，如筛选区）。

## 规则
- 页面自身是滚动容器，`keep-alive` 返回时恢复滚动位置（`onActivated / onDeactivated`）。
- 页面底部放一个 [GtmDataSource](./gtm-data-source.md)，供 `note` 跳转。
