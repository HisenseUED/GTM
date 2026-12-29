# 列表查询页（移动端）

筛选条 →（AI 总结）→ 明细区块（统计 + 导出 + 表格 + 分页）→ 数据说明。样本：我品价格巡检；同构：竞品价格监控、重点产品表现、竞品上新提醒。

## 结构
```
<div class="page">
  <gtm-sub-bar :period :filter-count @update:period @filter />      ← 固定
  [页面特有固定区]                                                  ← 如状态判定规则、管理重点产品按钮
  <div class="scroll"><van-pull-refresh><div class="body">
    <gtm-ai-summary … />
    <xxx-table …/>                 ← GtmSection → [统计标签] → GtmState → GtmTable → GtmPager
    <gtm-data-source page="…" />
  </div></van-pull-refresh></div>
  <gtm-filter-sheet … />  <gtm-process-sheet … />  …
</div>
```

## 明细区块（xxx-table.vue）
- 外层 `GtmSection title="…明细"`；`#extra` 放 [GtmExportButton](../components/buttons.md)（无数据禁用、导出中防重复点击）。
- 统计标签（我品价格巡检：严重 / 紧急 / 一般 / 待处理）在标题行下方，与标题行间距 8。
- 数据区包 [GtmState](../components/gtm-state.md)；表格用 [GtmTable](../components/gtm-table.md)，**点击行**弹出操作菜单（`van-action-sheet`：详情 / 处理 / 忽略等），不在行内放按钮。
- 分页用 [GtmPager](../components/gtm-pager.md)（每页 10 条）。
- 组件只接收 `data / loading / error / pageNum / pageSize / exporting`，向上抛 `retry / page / export / 行操作`。

## 导出明细
页面里 `handleExportDetail`：拉取已提交筛选下的全部明细 → `checkExportRows` 校验 → 构建表格 → 下载 → `showToast('已导出 N 条明细')`。失败提示 `GTM_TIPS.exportFailed` 或接口错误信息。细则见 [sheets-and-flows](./sheets-and-flows.md#明细导出)。

## 检查清单
- [ ] 顶部是 GtmSubBar 且在滚动区外
- [ ] 筛选草稿与已提交分离，查询回到第 1 页（见 data-flow）
- [ ] 明细区块有导出图标；表头灰底 fill-2
- [ ] 每个数据区都有 GtmState，失败可重试
- [ ] 分页、数据说明齐全
- [ ] 返回页面刷新（`onActivated`，首次跳过）
