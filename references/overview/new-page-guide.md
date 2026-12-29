# 新增 / 改造页面的步骤

> 前提：[需求文档](requirement-intake.md)已被用户确认。改已有页面的小调整可直接做，参考第 6 步起。

## 1. 先选模式，不要从零设计

| 需求 | 模式 | 参考实现（直接复制改） |
| --- | --- | --- |
| 筛选 + 明细表格 + 分页（常带 AI 总结 / 导出） | 列表查询页 | PC `views/gtm/price-inspection/`；移动端同名目录 |
| 多个独立模块聚合、共用筛选 | 看板页 | `views/gtm/daily-work/` |
| 只有一个列表 + 分页 | 简单列表页 | `views/gtm/history/` |

模式细则：PC [patterns](../design-system/patterns/README.md)，移动端 [patterns](../design-system/mobile/patterns/README.md)。

## 2. 数据层（shared，两端共用）

1. **类型与默认筛选**：`shared/src/types/gtm-pages.ts`（或 `gtm.ts`）加类型；默认筛选写一个 `createXxxFilter()`（参考 `utils/gtm-filter.ts` 里的 `createInspectionFilter`）。`cloneFilter` 是泛型，直接复用。
2. **接口**：`shared/src/api/gtm/<xxx>.ts` 写请求函数（用 `request.ts` 里的封装），并在 `api/gtm/index.ts` 导出。
3. **演示数据**：demo 模式下请求不出网，由 `api/gtm/demo-api.ts` 的 `handleDemoApi(path, body)` 按路径前缀分发；在里面加 `/gtm/<xxx>/` 分支返回演示数据（参考 `dailyData` 的写法）。
4. **composable**：`composables/gtm/use-<xxx>.ts`，照 `use-key-model.ts`：`filter`（草稿）/ `submitted`（已提交）/ `pageNum` `pageSize` / 每个数据块一个 `useAsyncData` / `query`（提交草稿并回到第 1 页）、`reset`、`loadAll`。数据流规则见 [data-flow](../design-system/patterns/data-flow.md)。

## 3. 路由与菜单

| 位置 | 做什么 |
| --- | --- |
| `shared/src/constants/gtm.ts` | `GTM_ROUTES` 加路由名；需要「数据更新时间」副标题就在 `PAGE_UPDATE_NOTES` 加一项 |
| `packages/web/src/router/index.ts` | 在 `GtmLayout` 的 `children` 里注册路由（懒加载 `views/gtm/<page>/index.vue`） |
| `packages/web/src/layouts/gtm-layout/gtm-sider.vue` | `MENUS` 数组加菜单项（可 `visible` 开关、`dividerBefore` 分组） |
| `packages/mobile/src/router/index.ts` | 同样注册；页面组件 `defineOptions({ name: 'GtmXxx' })` |
| `packages/mobile/src/layouts/gtm-layout/index.vue` | 需要保留状态的页面，把组件名加进 `KEEP_ALIVE_PAGES` |
| `packages/mobile/src/layouts/gtm-layout/gtm-sider.vue` | `MENUS` 加菜单项 |

页面权限：`GTM_PAGE_PERMISSIONS` 里加一行才受权限控制（默认 `GTM_ENABLE_PAGE_PERMISSION = false`，所有页都可访问）。

## 4. 视图

- 目录 `views/gtm/<page>/`：`index.vue`（编排：`refreshing`、弹窗显隐、`run()` 包装、`onActivated` 返回刷新）+ `xxx-filter.vue` + `xxx-table.vue`。
- **只用现成组件**：PC 见 [组件索引](../design-system/components/README.md)，移动端见 [组件索引](../design-system/mobile/README.md)。组件里没有的才新增 `gtm-*.vue`，并同步文档和画廊。
- 样式：Less + `<style module>`；颜色只用 `@gtm-*` / `GTM_COLORS`；移动端写 px（375 设计稿）。

## 5. 新组件必做三件事

1. 组件放 `components/gtm/gtm-xxx.vue`。
2. 写文档：PC `docs/components/<name>.md`，移动端 `docs/mobile/components/<name>.md`，并在对应 README 索引里加一行。
3. 在画廊加演示：PC `views/gtm/_gallery/section-*.vue`，移动端同名目录。

## 6. 收尾

- 改了 token → `pnpm gen:tokens`。
- 过 [质量门禁](quality-gates.md)，再 `scripts/preview.sh` 给出预览链接。
