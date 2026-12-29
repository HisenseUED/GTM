# 数据流与页面生命周期

所有查询类页面（`use-price-inspection`、`use-competitor-monitor`、`use-key-model`、`use-launch`、`use-daily-work`）用同一套写法。

## 1. 筛选草稿与已提交分离
| 状态 | 含义 | 谁修改 |
| --- | --- | --- |
| `filter` | **草稿**：筛选控件当前值 | 筛选区 `v-model` |
| `submitted` | **已提交**：最近一次点「查询」时的快照 | 仅 `query()` / `reset()` / `init()` |

- 所有数据请求（表格、AI 总结、数据说明、导出）**只读 `submitted`**，且用 `cloneFilter` 复制后传出。
- 导出、统计周期文案（`periodLabel`）也取 `submitted`，保证「看到的」和「导出的」一致。
- 用户改了筛选但没点查询时，页面数据不变。

```ts
function query() {
  submitted.value = cloneFilter(filter.value);   // 提交草稿
  pageNum.value = 1;                              // 回到第一页
  return loadAll();
}
function reset() { filter.value = createXxxFilter(ALL_VALUE); return query(); }
```

## 2. 请求状态：useAsyncData
`shared/composables/gtm/use-async-data.ts`，每个数据块一个：`{ data, loading, error, run }`。
- 自动维护 loading / error；**丢弃过期请求结果**（连续点查询只认最后一次）。
- `error` 是字符串，非空即失败，直接传给 `GtmState` 的 `error`。
- 不要在页面里手写 `try / catch + loading`。

## 3. 页面级 loading：run()
页面里有一个 `refreshing`，用来禁用 / 转圈刷新按钮和查询按钮：
```ts
const refreshing = ref(false);
async function run(task: () => Promise<void>) {
  refreshing.value = true;
  try { await task(); } finally { refreshing.value = false; }
}
```
- 查询 / 重置 / 刷新都经过 `run(...)`，模板里 `:loading="refreshing"`。
- 刷新（`handleRefresh`）= `run(loadAll)`：**保留已提交筛选与页码**；刷新后若表格失败，`message.error(GTM_TIPS.loadFailed)`。

## 4. keep-alive 与返回刷新
```ts
let isFirstEnter = true;
onMounted(() => run(xxx.init));         // 首次：加载下拉选项 → 默认查询
onActivated(() => {
  if (isFirstEnter) { isFirstEnter = false; return; }   // 首次进入已在 onMounted 查过
  handleRefresh();                                       // 再次进入：刷新，保留已提交筛选
});
```
- 下拉选项加载失败**不阻塞**数据查询（`init` 里 try/catch），只提示。

## 5. 跨页携带筛选
从看板点「查看全部」跳到列表页并带上条件：
1. 源页：把筛选写入 store（`gtmStore.setPending…Filter`），再 `router.push`。
2. 目标页：`init()` 与 `onActivated` 里用 `gtmStore.consumePending…Filter()` **一次性消费**；有值就 `applyFilter(pending)` 重新查询，没有就普通刷新。

## 6. 分页
- `pageNum` / `pageSize` 在数据 composable 里，默认 `DEFAULT_PAGE_SIZE = 15`，可选 `PAGE_SIZES = [15, 30, 50]`。
- `changePage` 只重载表格；`changePageSize` 回到第 1 页；`query` 回到第 1 页。
