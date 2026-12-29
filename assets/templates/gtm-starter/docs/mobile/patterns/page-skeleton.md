# 页面骨架（移动端）

## 层级
```
GtmLayout（layouts/gtm-layout）
├─ GtmNavBar          顶栏：菜单 | 标题 + 副标题 | 导出 + 刷新（由页面注册）
└─ <router-view> + keep-alive
   └─ 功能页 .page（flex 纵向，高 100%）
      ├─ GtmSubBar        固定：时间周期 + 筛选（滚动区外）
      ├─（可选）页面特有固定区：状态判定规则、管理重点产品按钮
      └─ .scroll（flex:1，overflow:auto）
         └─ van-pull-refresh
            └─ .body（gap 12，padding 0 12 12）
               ├─ GtmAiSummary（SHOW_AI_SUMMARY）
               ├─ 主内容：GtmSection（明细 / 模块）
               └─ GtmDataSource（必有）
   └─ 弹层：GtmFilterSheet / GtmPagePopup / …（放在 .page 内最后）
```

## 间距（px，375 设计稿）
- `.body`：内边距 `0 12 12`，**块间距 12**（用 `gap`，不加 margin）。顶部间距来自固定的 `GtmSubBar` 下内边距（8），内容滚动时在其下裁切。
- 固定区与滚动区之间的额外元素（如「管理重点产品」按钮）：行高 28、左右 16，上方 8（SubBar 下内边距）、下方 16。
- `GtmSection`：卡片内边距 16、内部间距 12。

## 顶栏操作
- 页面调用 `useGtmPageActions({ refresh, export? })` 注册；激活时生效、失活 / 卸载时移除。
- 刷新：保留已提交筛选与页码。导出：报告导出（弹 `GtmExportSheet`），明细导出走区块右侧图标，不走顶栏。
- 副标题（数据更新时间，如「我品数据10:00，20:00更新」）由布局按当前路由从 `PAGE_UPDATE_NOTES` 取；`use-gtm-nav-title` 只负责把对话页当前会话标题同步给顶栏。

## 规则
- 页面组件加 `defineOptions({ name: 'GtmXxx' })`，并加入布局的 `KEEP_ALIVE_PAGES`，keep-alive 保留状态与滚动位置。
- 下拉刷新用 `van-pull-refresh` 包整个内容；`refreshing` 与 `handleRefresh` 同 PC。
- 页面底部一定有 `GtmDataSource`。
- 轻提示统一 `showToast`。
