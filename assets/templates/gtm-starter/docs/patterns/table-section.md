# 表格区块与分页

明细表格的标准容器：`GtmSection(marked)` → 统计 / 导出 → `GtmState` → 表格 → 分页。

## 结构
```
<gtm-section title="我品价格巡检明细" marked>
  <template #extra>
    统计标签（GtmLevelTag count…）  ·  [导出明细]
  </template>
  <gtm-state :loading :error :empty="!data?.total" @retry="emit('retry')">
    <n-data-table :columns :data :row-key :single-line :scroll-x size="small" :theme-overrides="TABLE_EMPTY_OVERRIDES">
      <template #empty><gtm-empty /></template>
    </n-data-table>
  </gtm-state>
  <div v-if="data?.total" class="pager">
    <n-pagination … />
  </div>
</gtm-section>
```

## 表格
- 样式按 [表格规范](../components/table.md)：有合并单元格用 `:single-line="false"`，否则 `true`。
- `size="small"`；宽表用 `scroll-x`，首列（型号 / 渠道）固定左侧、操作列固定右侧；`row-key` 必须提供。
- 空状态用 `TABLE_EMPTY_OVERRIDES`（`hooks/use-gtm-theme.ts`）+ `<gtm-empty>`，高 110。
- 明细行**不做整行底色高亮**（设计稿 V1.1）；异常用标签、红色文字等行内元素表达。
- 数值格式化统一用 `shared/utils/gtm-format`（`formatPrice` / `formatPercent` / `formatNumber`）。

## 标题栏右侧（extra）
- 统计标签：`GtmLevelTag` 加 `count`，居右；「待处理 N」是 `fill-2` 灰底、`text-1` 文字的同尺寸标签（2 8 内边距，12px / 20）。
- 「导出明细」：次要按钮，图标在前（Arco `IconDownload`），`loading` 绑定导出中，无数据时 `disabled`。

## 分页
```vue
<div v-if="data?.total" :class="$style.pager">
  <n-pagination
    :page="pageNum" :page-size="pageSize" :item-count="data.total"
    :page-sizes="PAGE_SIZES" show-size-picker show-quick-jumper
    @update:page="emit('page', $event)" @update:page-size="emit('page-size', $event)"
  >
    <template #prefix>共 {{ data.total }} 条</template>
  </n-pagination>
</div>
```
```less
.pager { display: flex; justify-content: flex-end; }
```
- **右对齐**；`total` 为 0 时整块不渲染。
- 前缀固定「共 N 条」；明细表格带快速跳转，简单列表页不带。
- 页码、上 / 下一页的外观由全局 `Pagination` 主题统一（页码 36×36、圆角 4、选中态浅主色底 + 主色加粗、无描边），**不要在页面里覆盖**。
