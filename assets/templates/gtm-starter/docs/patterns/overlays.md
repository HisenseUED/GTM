# 弹窗模式

外壳统一用 [GtmModal](../components/gtm-modal.md)（删除确认除外，见 [delete-confirm](../components/delete-confirm.md)）。弹窗组件自己持有 `show`（`v-model:show`），页面只管显隐和传参。

## 0. 消息型（只有文字）
信息通知、结果提示、需要用户确认的一句话：用 `GtmModal size="xs"`（400 宽，Figma 简单模式）。
- 没有关闭按钮、没有分割线，只能点底部按钮。
- 有状态含义才传 `status`（`info` / `success` / `warning` / `error`）显示标题图标；没有含义就不要图标。
- 删除确认是它的特例，走 `useGtmDeleteConfirm`。
- 超过一两句话、带表格 / 图表 / 表单的内容不属于消息型，用 sm / md / lg。

## 1. 详情 / 证据链（只读，打开后加载）
样本：`gtm-evidence-modal`（我品巡检 / 竞品监控共用）。
- 页面先设置查询参数、再置 `show = true`；弹窗 `watch(show)` 为 true 时**才请求**，所以弹窗要**先打开再加载**，加载中用 `GtmState`。
- 一个弹窗服务多个场景时用 `query.scene` 区分，不要复制弹窗。
- 弹窗里的「问 AI」抛 `ask`，页面用 `askAi` 处理。

## 2. 表单处理（提交后改变数据）
样本：`gtm-process-modal`。
- 表单用 Naive `NForm` + `rules`，必填项给明确文案（「请选择处理联系人」）。
- 提交中禁用按钮；成功后 `message.success`（如「已生成跟进任务」）、抛 `success`、关闭弹窗；失败 `message.error('提交失败，请稍后重试')`，弹窗保持打开。
- 页面在 `@success` 里**只重载受影响的数据**（表格或单个模块），不重载全页。
- 底部按钮：取消在左、确定在右。

## 3. 导出报告
样本：`gtm-export-modal`。
- 入参：`module-name`（用于默认文件名）、`module-key`、`filter`（传**已提交筛选**）。
- 选格式（PDF / Word）+ 报告名（默认「模块名_YYMMDD」）；提交后提示「已提交，生成中」，完成后自动下载，60s 超时提示导出失败。
- 与表格里的「导出明细」不同：后者直接下载 xlsx，需先 `checkExportRows` 校验无数据 / 超过上限并提示。

## 4. 维护类大弹窗
样本：`base-price-modal`、`gtm-manage-products-modal`。
- 表格 + 行内编辑 / 删除 + 新增；删除统一走 `useGtmDeleteConfirm`。
- 数量上限由 `max` 控制（重点产品表现 100、每日重点工作 3），超出提示「最多可添加 N 个重点产品」；确认时至少保留 1 个，否则提示「请至少选择 1 个重点产品」。
- 变更成功抛 `changed`，页面据此重载。

## 通用规则
- 页面里所有弹窗放在 `GtmPage` 内最后，按「导出 → 证据 → 处理 → 其他」排列。
- 不允许点遮罩关闭；只能 ✕ 或底部按钮。
- **分割线**：含表单（输入、选择、勾选、可编辑表格）的弹窗给 `GtmModal` 传 `divided`；只读详情、纯文字弹窗不传。详见 [gtm-modal](../components/gtm-modal.md)。
- 失败文案用 `GTM_TIPS.modalFailed` / `evidenceFailed`。
