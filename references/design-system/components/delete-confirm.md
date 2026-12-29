# 删除确认（useGtmDeleteConfirm）

路径：PC `hooks/use-gtm-delete-confirm.ts`；移动端 `mobile/src/utils/gtm-delete-confirm.ts`（样式 `.gtm-delete-confirm` 在 `mobile-global.less`）。Figma 511:60137。

版式与 [GtmModal 的 `xs` 消息型](./gtm-modal.md)完全一致（Figma「对话框布局方案」小尺寸，400 宽，节点 5564:49769 / 5571:55752 / 5571:55921），区别只有两点：它走 Naive 的 `useDialog`（命令式调用，不用写 `<gtm-modal>`），图标和按钮色固定为警示橙 / 危险红。

## 视觉
- 宽 400，圆角 8，内边距 24 32 32 32。
- 标题固定「删除确认」+ 橙色警示图标（`warning`），16px 加粗；标题与正文间距 16。
- 正文 14/22 text-1，**文案由业务传入**：`确定删除「xxx」吗？删除后无法恢复。`
- 按钮固定「取消」「确定」，右对齐，间距 8；**使用全局按钮样式，不单独设高度**（与 `xs` 消息型弹窗等高）；「确定」为危险色 `danger` 主要按钮。

## 用法
```ts
const deleteConfirm = useGtmDeleteConfirm();
deleteConfirm.confirmDelete({
  content: `确定删除「${name}」吗？删除后无法恢复。`,
  onConfirm: async () => { await api.remove(id); },   // 返回 false 或抛错则保留弹窗
});
```

## 规则
- 数值（宽 400、圆角 8、内边距 24 / 32 / 32、标题 16、正文 14/22、按钮间距 8、全局按钮高度）与 `xs` 保持同步：改 `xs` 版式时，这里和 `use-gtm-delete-confirm.ts` 里的 `DIALOG_STYLE` 等常量一起改。
- 其他需要确认的消息（信息通知、成功提示等）用 `GtmModal size="xs" status="…"`，不要在这个 hook 上加分支。
- **不要再用 Popconfirm 或自定义标题。**
- 依赖 Naive 的 `useDialog`，`NDialogProvider` 已在 `NaiveProvider` 里提供。
