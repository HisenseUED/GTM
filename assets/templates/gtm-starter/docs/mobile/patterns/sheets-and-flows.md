# 弹层与流程（移动端）

## 选哪种弹层
| 场景 | 用 |
| --- | --- |
| 筛选、周期、固定选项选择、导出报告、简单确认类表单 | [GtmSheet](../components/gtm-sheet.md) 及派生（底部弹窗） |
| 价格异常处理、证据链、选择联系人、管理重点产品、文件库预览等有独立输入 / 较长内容 | [GtmPagePopup](../components/gtm-page-popup.md)（整页） |
| 下载格式等少量选项 | [GtmPopoverMenu](../components/gtm-popover-menu.md) |
| 删除确认 / 轻提示 | `showDeleteConfirm` / `showToast` |

## 通用规则
- 弹层放在页面 `.page` 最后；显隐用 `v-model:show`，弹层自己不发请求（除「打开后再加载」的只读详情）。
- 二级选择在当前弹窗内切换视图（`showBack`），不叠第二层弹窗。
- 提交成功：`showToast` 文案 → 关闭弹层 → 页面只重载受影响的数据（表格或单个模块）。

## 导出报告
`GtmExportSheet`：选格式（PDF / Word）+ 报告名（默认「GTM模块名_YYMMDD」）；提交后提示「已提交，生成中」，完成自动下载，60 秒未完成提示导出失败。入参 `moduleName`、`moduleKey`、`filter`（传**已提交筛选**）。入口是顶栏下载图标（页面注册 `export`）。

## 明细导出
入口是区块标题右侧的 [GtmExportButton](../components/buttons.md)。统一流程：
1. 拉取**已提交筛选**下的全部明细（不是当前页）。
2. `checkExportRows(count)`：空 → 「无数据」；超过 `EXPORT_MAX_ROWS` → `exportOverLimitTip(total)`；有提示就 `showToast` 并返回。
3. 构建表格（共享函数，列与 PC 一致）并下载：CSV 用 `downloadCsvRows`，多 Sheet xlsx 用 `downloadXlsxSheets`。
4. `showToast('已导出 N 条明细')`；失败用 `GTM_TIPS.exportFailed`。

| 页面 | 格式 | 文件名 |
| --- | --- | --- |
| 重点产品表现 | CSV | `重点产品表现-明细-YYYYMMDD.csv` |
| 竞品上新提醒 | CSV | `竞品上新提醒-明细-YYYYMMDD.csv` |
| 竞品价格监控 | xlsx（1 个 Sheet） | `竞品价格监控_明细_{周期标识}.xlsx` |
| 我品价格巡检 | xlsx（修改前 / 修改后 2 个 Sheet） | `我品价格巡检_明细_{周期标识}.xlsx` |

下载函数点击后**延迟 1 秒再释放 Blob 地址**，避免 iOS Safari 取消下载。

## 行操作
明细行点击后弹出 `van-action-sheet`（详情 / 处理 / 忽略等），危险操作文字用 `danger` 色；「忽略」需二次确认（`showConfirmDialog`）。
