# 维护模板与上传 GitHub

## 模板从哪来

模板 `assets/templates/gtm-starter/` 和设计规范 `references/design-system/` 都是**从活工程同步**的快照：

```
UX file/GTM竞价策略助手/gtm-competition-assistant-fe-demo   ← 活工程（在这里改）
        │  scripts/sync-template.sh
        ▼
assets/templates/gtm-starter/        可运行模板（整个 demo）
references/design-system/            docs/ 的完整副本（token / PC 组件 / 移动端组件 / 页面模式）
```

活工程改了页面、组件、token 或文档后，运行 `scripts/sync-template.sh` 即可更新 skill；**不要直接改模板目录**（会被下次同步覆盖）。

同步时排除：`node_modules`、`.git`、`dist*`、`openspec`、`.trellis`、`.qoder`、`.kiro`（AI 工具过程文件）、`.mcp.json`（含 token）、`.env.dev/test/prod`（环境专属）、`AGENTS.md`、`CONTRIBUTING*`、`deploy`（内网部署配置）、`license`；并把 `.env` 里的联调网关地址替换成占位。

## 体积评估（能否上传 GitHub）

| 项 | 数值 | GitHub 限制 |
| --- | --- | --- |
| 模板文件数 | 约 800 | 无硬限制 |
| 模板大小 | 约 5.9MB（压缩后 3.9MB） | 仓库建议 < 1GB |
| 最大单文件 | 529KB（`awake-sprite.png`） | 单文件 < 100MB（50MB 起警告） |

结论：**整个 demo + PC + 移动端放在一个 skill 里即可，不需要拆分**。

## 公开发布说明
本仓库为公开仓库，内网信息已处理：
| 位置 | 处理 |
| --- | --- |
| `.npmrc` | 不含内网 npm 源；内网地址用 `.npmrc.example` 的占位格式自行填写 |
| `vite.config.ts`（web / mobile） | 本地代理默认指向 `http://localhost:9999`，真实网关用环境变量 `VITE_GTM_GATEWAY`、`VITE_MSC_GATEWAY` 指定 |
| `public/config.js` | SSO 地址为 `sso.example.com` 占位，部署时替换 |
| `.env`、`gtm-auth.ts`、`constants/gtm.ts` | 系统编码、菜单编码为占位 `L0000`，真实值联调时用环境变量覆盖 |

另外：`@jhkfe/*` 是内部私有包，外部使用者无法安装 PC 端依赖，只有能访问公司内网 npm 源的人才能运行 PC 端；移动端不依赖它。
