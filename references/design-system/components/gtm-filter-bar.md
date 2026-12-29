# GtmFilterBar 筛选区外壳

路径：`components/gtm/gtm-filter-bar.vue`。筛选项自适应换行，右侧固定「重置」「查询」。

| 名称 | 类型 | 默认 | 说明 |
| --- | --- | --- | --- |
| `loading` | `boolean` | `false` | 查询按钮加载中 |
| `period` | `IPeriodValue \| null` | `null` | 传入后，点击查询前校验：自定义周期未选日期范围时提示并拦截 |

插槽：默认（放筛选控件）、`extra`（按钮区左侧追加）。事件：`reset`、`query`。

## 规则
- **点击「查询」才更新全页**，筛选项变化本身不触发请求。
- 有时间周期筛选时务必传 `period`。

```vue
<gtm-filter-bar :period="period" :loading="loading" @reset="reset" @query="query">
  <gtm-period-select v-model="period" />
  <gtm-multi-select v-model="channels" :options="channelOptions" all-label="全渠道" aria-label="渠道" />
</gtm-filter-bar>
```
