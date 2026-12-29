# 预览与交付

产品经理（PM）只需要「对话 + 浏览器预览」：**不要让 PM 碰终端，不要把编译报错甩给 PM**，自己修好再交付。

## 一条命令生成预览链接

```bash
# 在 skill 目录下（或用绝对路径）
scripts/scaffold.sh <新工程目录>            # 首次：复制模板并安装依赖
scripts/preview.sh <工程目录> [pc|mobile|both] [--dev] [--no-gate]
scripts/preview.sh status <工程目录>        # 查看当前链接
scripts/preview.sh stop <工程目录>          # 停止
```

`preview.sh` 默认输出**静态版**，依次做：依赖缺失则安装 → token 同步 → demo 构建到 `<工程>/.preview/site/`（PC 在 `/gtm/`，移动端在 `/gtm/m/`，无需后端）→ 用一个静态服务托管（端口从 1002 起，被占用自动顺延，PC 和移动端同端口）→ 打印链接（也写入 `<工程>/.preview/links.txt`）。构建约 1–2 分钟；服务在后台常驻，脚本会正常返回。

**为什么默认静态版**：dev 模式会逐个请求 `gtm-page.vue` 这类源文件，文件名带 `gtm` 会被浏览器广告 / 内容拦截器（如 Safari 内容拦截器、AdBlock）拦掉，控制台报 `ERR_BLOCKED_BY_CONTENT_BLOCKER`，页面空白。静态版文件名带哈希、请求少，不受影响。

需要热更新（边改边看）时加 `--dev`，会启动 vite dev server（PC 默认 1002、移动端 1003，被占用顺延）。

输出示例：

```
PC 端
  本机      http://localhost:1007/gtm/#/daily-work
  局域网    http://10.x.x.x:1007/gtm/#/daily-work
  组件画廊  http://localhost:1007/gtm/#/_gallery
移动端
  本机      http://localhost:1008/gtm/m/#/daily-work
  局域网(手机)  http://10.x.x.x:1008/gtm/m/#/daily-work
  组件画廊  http://localhost:1008/gtm/m/#/_gallery
```

## 交付话术（给 PM 的回复）

1. 一句话说明做了什么（改了 / 新增了哪些页面）。
2. **直接给出可点击的链接**：优先「本次改动的页面」的直达地址（把 `#/daily-work` 换成对应路由），再给首页和画廊。手机预览给「局域网」链接，并提醒手机和电脑要在同一网络。
3. 如实说明验证了什么、没验证什么（例如「已在浏览器里打开确认页面能渲染，交互细节没逐个点过」）。
4. 不要贴终端输出、不要讲 pnpm / vite。

## 常见情况

| 情况 | 处理 |
| --- | --- |
| 端口被占用 | 不用管，脚本自动顺延；以脚本打印的链接为准 |
| 页面空白，控制台 `ERR_BLOCKED_BY_CONTENT_BLOCKER` | 浏览器内容拦截器拦了 `gtm` 文件名。用默认静态版（不加 `--dev`）；仍空白就对 `localhost` 关闭拦截器或换浏览器 |
| 页面空白 | 先 `vite build --mode demo` 定位报错（dev server 不报错也可能空白），修好后刷新；不要把报错抛给 PM |
| 预览进程意外停止 | 重新运行 `preview.sh`，确认恢复后再告知 |
| 手机打不开局域网链接 | 确认同一 Wi-Fi、电脑防火墙放行该端口；仍不行就让 PM 在电脑上看（移动端会显示为居中的手机宽度栏） |
| 改了代码 | 静态版需重新运行 `preview.sh` 重新构建；`--dev` 模式热更新，刷新即可。**不要**重复 `scaffold` |
| 想给别人看静态版 | 默认就是静态版：把 `<工程>/.preview/site/` 用任意静态服务托管即可（PC 在 `/gtm/`，移动端在 `/gtm/m/`） |

## 依赖与环境

- Node ≥ 18；pnpm 9（没有时脚本自动用 `npx pnpm@9.15.9`）。
- `.npmrc.example` 给出**内网 npm 源**的填写格式（复制为 `.npmrc` 并填入公司内网地址），PC 端依赖的 `@jhkfe/ant-design-vue`、`@jhkfe/op-ui` 是内部私有包，**需要在内网环境安装**。
- 原工程的 `pnpm-lock.yaml` 与 `packages/mobile/package.json` 不一致（缺 `@arco-design/web-vue`），脚本会自动从严格安装回退到普通安装并更新 lockfile。
