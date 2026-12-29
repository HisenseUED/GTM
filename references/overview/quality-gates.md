# 质量门禁

## G0：生成前
- 需求文档已被用户确认（见 [requirement-intake](requirement-intake.md)）；或属于可跳过的情形。

## 自动门禁（`scripts/preview.sh` 默认会跑）
| 项 | 命令 | 失败怎么办 |
| --- | --- | --- |
| token 同步 | `node scripts/gen-gtm-tokens.mjs --check` | 改过 `gtm-tokens.less` 后运行 `pnpm gen:tokens` |
| PC 构建 | `packages/web`：`vite build --mode demo` | 看构建日志，修到通过 |
| 移动端构建 | `packages/mobile`：`vite build --mode demo` | 同上 |

> **Vite dev server 不做类型检查**，也不会因为模板里的非法语法拒绝启动，只会让页面变空白。所以先过构建门禁，再起预览。
> 工程里 `vue-tsc` 有少量**原有**类型报错（如 `activity-modal` 下拉选项类型、`gtm-ai-summary` 未使用变量），不作为门禁；但**你新增 / 修改的文件不能新增报错**：改完用 `vue-tsc --noEmit -p packages/<web|mobile>/tsconfig.json` 过滤自己改的文件检查。

## 自检清单（生成后逐项过）
- [ ] **颜色**：没有新增十六进制色值；Less 用 `@gtm-*`，JS 用 `GTM_COLORS`。移动端取主色用 `primary5`，不用 `primary`。
- [ ] **图标**：同一语义一个图标；移动端全部用 `gtm-icon`（尤其「下载」）。
- [ ] **页面骨架**：PC 用 `GtmPage`（标题栏操作顺序：刷新 → 导出 → 页面特有）；移动端固定 `GtmSubBar` + 滚动区 + `van-pull-refresh`。
- [ ] **数据区**：每个数据块外包 `GtmState`（加载 / 失败可重试 / 空）。
- [ ] **筛选**：草稿与已提交分离；PC 点「查询」、移动端点「确定」才提交并回到第 1 页。
- [ ] **表格**：按表格规范（PC 行高 40 / 移动端行高 36，表头灰底，只有横向分割线，数值右对齐，涨红跌蓝）。
- [ ] **弹窗**：PC 用 `GtmModal`（含表单传 `divided`，只有文字用 `xs`）；移动端用 `GtmSheet` / `GtmPagePopup`；删除确认用统一函数。
- [ ] **页面底部**有 `GtmDataSource`。
- [ ] **导出**：明细导出走共享函数，无数据 / 超上限有提示。
- [ ] **移动端**：写 px（375 设计稿）；ECharts 内尺寸用 `useRemScale().px`；页面加入 `KEEP_ALIVE_PAGES`。
- [ ] **文档与画廊**：新增 / 改了组件，同步了文档和画廊。
- [ ] **预览**：用浏览器实际打开过关键页面（不只看构建通过）。
