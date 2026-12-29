# GtmPagePopup 全屏页弹层

路径：`components/gtm/gtm-page-popup.vue`；Figma 价格异常处理 / 证据链 / 选择联系人等整页。基于从右侧滑入的 `van-popup`。

| 名称 | 类型 | 说明 |
| --- | --- | --- |
| `v-model:show` | `boolean` | 显隐 |
| `title` | `string` | 导航标题（`van-nav-bar`，左箭头返回） |

插槽：`top`（导航下方固定区，如搜索框）、默认（可滚动内容）、`footer`（底部固定按钮）。

## 规则
- 内容超过一屏或需要独立输入 / 选择流程时用整页；简单选择用 [GtmSheet](./gtm-sheet.md)。
- 返回箭头只关闭本弹层，不影响页面筛选状态。
