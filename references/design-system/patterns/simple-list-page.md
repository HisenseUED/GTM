# 简单列表页

没有筛选条件、只有一个列表和分页的页面。样本：历史对话。

## 结构
```
<gtm-page title desc>
  <gtm-state :loading :error error-text :empty="!list.length" empty-text @retry="load">
    <ul> 列表项 </ul>
  </gtm-state>
  <div v-if="total" class="pager"> 分页 </div>
</gtm-page>
```

## 规则
- 不放 `note`、不放 GtmDataSource（没有数据口径可说明）。
- 失败文案、空状态文案要针对页面写（「加载失败，请重试」「暂无历史对话」），其余沿用 `GTM_TIPS`。
- 列表项一行一个：图标 + 标题 + 时间 + 行末操作按钮（次要按钮 small）；整行可点击进入。
- 分页同 [table-section](./table-section.md)，但**不带快速跳转**（`show-quick-jumper` 只在明细表格用）。
- 分页的页码、页大小在组合函数里维护，`changePage` / `changePageSize` 后重新请求。
