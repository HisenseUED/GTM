# 轻提示与删除确认

## 删除确认 `showDeleteConfirm`
路径：`utils/gtm-delete-confirm.ts`（外观样式 `.gtm-delete-confirm` 在 `styles/mobile-global.less`）；Figma 511:60137。

```ts
showDeleteConfirm({
  message: `确定删除「${name}」吗？删除后无法恢复。`,
  beforeConfirm: async () => { await api.remove(id); return true; },   // 返回 false 保留弹窗
}).then(() => { /* 已确认 */ }).catch(() => { /* 取消 */ });
```

- 标题固定「删除确认」，按钮固定「取消」「确定」，正文左对齐，**文案由业务传入**。
- 返回 Promise：确定时 resolve，取消时 reject（要 `.catch`）。
- 与 PC 的 [删除确认](../../components/delete-confirm.md) 语义一致。

## 轻提示
- `showToast('文案')`：除点赞成功外**均为纯文字提示**（Figma Toast 轻提示），最大宽度 272。
- `showLikeToast()`（`utils/gtm-toast.ts`）：点赞成功，唯一带 24px 点赞图标的提示。
- 失败 / 空 / 超限文案统一用 `GTM_TIPS`、`EXPORT_EMPTY_TIP`、`exportOverLimitTip`。
