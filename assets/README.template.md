# GTM 竞价策略助手 · 前端模板（PC + 移动端）

基于「GTM 竞价策略助手」设计演示工程裁出的可运行模板：Vue 3 + TypeScript + Vite 的 pnpm monorepo，带 PC 端、移动端和共享层，**demo 模式下所有接口返回浏览器内的演示数据，不需要后端**。

```
packages/
├─ web/     PC 端（Naive UI + Arco 图标 + ECharts，Vite，端口 1002，路径 /gtm/）
├─ mobile/  移动端 H5（Vant 4 + ECharts，Vite，端口 1003，路径 /gtm/m/）
└─ shared/  两端共用：设计 token、接口与 mock、composables、类型、工具
docs/       设计规范（token / PC 组件 / 移动端组件 / 页面模式），与画廊一一对应
```

## 起步

```bash
# 依赖：Node >= 18，pnpm 9（没有 pnpm 时可用：npx -y pnpm@9.15.9 <命令>）
pnpm install
pnpm --filter @chatbi/web exec vite --mode demo        # PC：http://localhost:1002/gtm/
pnpm --filter @chatbi/mobile exec vite --mode demo     # 移动端：http://localhost:1003/gtm/m/
```

- 组件画廊：PC `/gtm/#/_gallery`，移动端 `/gtm/m/#/_gallery`（只在 demo 模式下注册）。
- 质量门禁：`pnpm check:tokens`（token 与 Less 同步）+ 两端 `vite build --mode demo` 通过。工程里 `vue-tsc` 有少量原有类型报错，不作为门禁。
- 改 token：编辑 `packages/shared/src/styles/gtm-tokens.less`，运行 `pnpm gen:tokens`。

## 注意

- `.npmrc.example` 给出内网 npm 源的填写格式（复制为 `.npmrc` 并填入公司内网地址）（`@jhkfe/*` 为内部私有包，PC 端依赖），需在内网环境安装。
- 样式里不写十六进制色值：Less 用 `@gtm-*`，JS 用 `GTM_COLORS`。详见 `docs/components/tokens.md`。
