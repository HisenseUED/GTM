# 页面骨架

所有侧栏二级页面的最外层都是 [GtmPage](../components/gtm-page.md)。

## 尺寸与间距（来自 `gtm-page.vue`）
- 页面自身是滚动容器；**标题栏吸顶**（sticky），底部 1px `border-2` 分割线。
- 标题栏：内边距 上 16 / 左右 24 / 下 8；标题 20px 加粗 text-1；描述 12px text-3；标题与描述间距 4。
- 主体：内边距 上 16 / 左右 24 / 下 24；**主体内各块纵向间距 16**（用 `gap`，不要给子块加 margin）。

## 标题栏
```
[标题]  [note 灰色框]  [title-extra]                    [刷新] [导出报告] [页面特有按钮]
描述（12px，说明这个页面做什么）
```
- `title`：与侧栏菜单名称一致。
- `desc`：一句话，说明页面职责。
- `note`：数据更新备注（来自 `PAGE_UPDATE_NOTES`），点击滚动到页面底部的数据更新时间。
- **操作区顺序（Figma）：刷新 → 导出报告 → 页面特有按钮（如底价维护）**，按钮间距 12。
- 刷新用 [GtmRefreshButton](../components/gtm-refresh-button.md)；其余用次要按钮（`NButton` 默认样式），图标在前。
- 导出、底价维护等有开关的功能用 `SHOW_*` 常量控制（`shared/constants/gtm.ts`）。

## 页面内垂直顺序
```
标题栏
├─（可选）页面特有说明条，如「状态判定」规则
├─ 筛选区（GtmFilterBar）
├─（可选）AI 总结（GtmAiSummary）
├─ 主内容：表格区块 / 多个模块
├─ 数据说明（GtmDataSource，必有，放主内容之后）
└─ 弹窗（导出 / 证据链 / 处理 / 维护…），放在 GtmPage 内最后
```

## 规则
- 页面组件加 `defineOptions({ name: 'GtmXxx' })`，配合 keep-alive 保持状态与滚动位置。
- 页面底部一定有 [GtmDataSource](../components/gtm-data-source.md)，否则标题栏 `note` 无处可跳。
- 页面文案（提示、失败、空）用 `GTM_TIPS`，不要各页自写。
