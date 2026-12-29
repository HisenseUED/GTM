# GTM 竞价策略助手 · 移动端组件规范

移动端（`packages/mobile`，Vue 3 + Vant 4，嵌入 H5 / webview）可复用组件与样式规范。PC 端见 [../components/README.md](../components/README.md)。

- **看效果**：以 demo 模式运行或构建后，访问 `#/_gallery`（静态预览：`/gtm/m/#/_gallery`；开发：`cd packages/mobile && npx vite --mode demo`）。仅 demo 模式注册路由。桌面浏览器里是居中的手机宽度栏，属正常显示。
- **看规则**：本目录。组件一份一文件，页面模式在 [patterns](./patterns/README.md)。

## 约定（新增页面前必读）

1. **颜色一律用 token**，样式里用 `@gtm-*`，JS 里用 `GTM_COLORS`，不写十六进制色值。移动端主色是 **primary-5（#22BBB3）**，和 PC（primary-6 #00AAA6）不同；JS 里取主色用 `GTM_COLORS.primary5`，详见 [../components/tokens.md](../components/tokens.md) 的「移动端差异」。
2. **尺寸直接写 px**（375 设计稿），构建时由 `postcss-pxtorem`（根字号 37.5）+ `amfe-flexible` 自动转 rem。ECharts 画布内的字号 / 间距不会自动缩放，要用 `useRemScale().px(n)` 换算。
3. **先找现成组件**。表里没有的，才在 `components/gtm/` 新增 `gtm-*.vue`。新增 / 修改组件要同步三处：组件、本目录文档、画廊演示。
4. **图标统一用 `gtm-icon`**（`<gtm-icon name="download" :size="20" />`）。同一语义只用一个图标（如所有「下载」都是 `download`），不要混用 Arco / Vant 图标。
5. **轻提示**用 Vant `showToast`（纯文字），点赞成功用 `showLikeToast`；**删除确认**用 `showDeleteConfirm`。不要自己拼弹窗。
6. 数据请求与筛选流程沿用 shared 的 composable（`use-xxx`），写法见 [data-flow](./patterns/data-flow.md)。

## 组件索引

| 场景 | 组件 | 文档 |
| --- | --- | --- |
| 顶栏 | GtmNavBar | [gtm-nav-bar](./components/gtm-nav-bar.md) |
| 二级筛选条（周期 + 筛选） | GtmSubBar | [gtm-sub-bar](./components/gtm-sub-bar.md) |
| 搜索 | GtmSearchBar | [gtm-search-bar](./components/gtm-search-bar.md) |
| 模块卡片 | GtmSection | [gtm-section](./components/gtm-section.md) |
| 加载 / 失败 / 空 / 内容 | GtmState | [gtm-state](./components/gtm-state.md) |
| 空状态 | GtmEmpty | [gtm-empty](./components/gtm-empty.md) |
| 全局提示 | GtmAlert | [gtm-alert](./components/gtm-alert.md) |
| 展开更多 | GtmExpandMore | [gtm-expand-more](./components/gtm-expand-more.md) |
| 按钮（管理重点产品 / 导出明细） | GtmAddModelButton / GtmExportButton | [buttons](./components/buttons.md) |
| 图标 | GtmIcon | [gtm-icon](./components/gtm-icon.md) |
| 明细表格 | GtmTable | [gtm-table](./components/gtm-table.md) |
| 分页 | GtmPager | [gtm-pager](./components/gtm-pager.md) |
| 预警等级 / 处理状态标签 | GtmTags | [gtm-tags](./components/gtm-tags.md) |
| 多选框 | GtmCheckbox | [gtm-checkbox](./components/gtm-checkbox.md) |
| 图表 | GtmEchart | [gtm-echart](./components/gtm-echart.md) |
| AI 总结 | GtmAiSummary | [gtm-ai-summary](./components/gtm-ai-summary.md) |
| 数据说明 | GtmDataSource | [gtm-data-source](./components/gtm-data-source.md) |
| 底部弹窗（含周期 / 筛选 / 滚轮） | GtmSheet 及其派生 | [gtm-sheet](./components/gtm-sheet.md) |
| 全屏页弹层 | GtmPagePopup | [gtm-page-popup](./components/gtm-page-popup.md) |
| 浮窗菜单 | GtmPopoverMenu | [gtm-popover-menu](./components/gtm-popover-menu.md) |
| 轻提示 / 删除确认 | showToast / showDeleteConfirm | [delete-confirm](./components/delete-confirm.md) |
| 设计 token | gtm-tokens.less | [../components/tokens.md](../components/tokens.md) |

## 与 PC 端的差异（做双端功能时注意）

| 项 | PC | 移动端 |
| --- | --- | --- |
| 主色 | primary-6 `#00AAA6` | primary-5 `#22BBB3` |
| 模块容器 | `GtmSection`（标题 16px 加粗，可灰底 / 带边） | `GtmSection`（标题 16px **500**，白色圆角 12 卡片，plain 无底） |
| 表格 | Naive DataTable，行高 40，表头 fill-1 | `GtmTable` 横滑，行高 36（内边距 7/16），表头 **fill-2**，只有横向分割线 |
| 分页 | `n-pagination`，共 N 条 + 快速跳转 | `GtmPager` 胶囊：上一页 / 当前/总页 / 下一页 |
| 弹窗 | `GtmModal`（xs/sm/md/lg） | `GtmSheet` 底部弹窗 / `GtmPagePopup` 整页 |
| 数据说明 | 单一样式（灰底条） | 白色卡片；另有灰底 `card` 变体（仅价格详情弹窗使用，待确认是否统一） |
| 明细导出 | 区块右上角「导出」文字按钮 | 区块标题右侧 `GtmExportButton` 图标 |

## 待补

- 页面里仍有若干业务组件未成文（`daily-work/*`、`chat/*`、`evidence`、`launch-detail`），被复用到第二处时再补。
- `GtmExportSheet`（导出报告）、`GtmProcessSheet`（价格异常处理）、`GtmKeyProductPicker`、`GtmContactPicker` 属业务弹层，见 [页面模式·弹层与流程](./patterns/sheets-and-flows.md)。
