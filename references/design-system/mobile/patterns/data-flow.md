# 数据流与页面生命周期（移动端）

与 PC 端**完全相同**，详见 [../../patterns/data-flow.md](../../patterns/data-flow.md)。这里只列移动端的对应写法。

| 主题 | 移动端写法 |
| --- | --- |
| 筛选草稿 / 已提交 | `filter`（草稿）/ `submitted`（已提交）；筛选弹窗内编辑草稿，**点「确定」才提交**并回到第 1 页 |
| 周期 | `GtmSubBar` 的周期面板确认后立即更新 `submitted.period` 并查询（无单独「查询」按钮） |
| 请求状态 | `useAsyncData`（loading / error / 丢弃过期结果），错误字符串直接传给 `GtmState` |
| 页面级 loading | `refreshing` + `run()`；`van-pull-refresh v-model="refreshing"` |
| 返回刷新 | `isFirstEnter` + `onActivated`：首次进入跳过，再次进入 `handleRefresh()`（保留已提交筛选） |
| 跨页携带筛选 | `gtmStore.setPending…Filter` → 目标页 `consumePending…Filter()` 一次性消费 |
| 顶栏刷新 | `useGtmPageActions({ refresh })`，与下拉刷新共用 `handleRefresh` |

刷新后若主数据失败，`showToast(GTM_TIPS.loadFailed)`。
