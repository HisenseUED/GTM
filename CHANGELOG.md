# gtm · CHANGELOG
## v1.1.0 · 2026-12-29
### 调整
- `preview.sh` 默认输出静态版预览：构建到 `.preview/site/` 后用静态服务托管，PC 和移动端共用一个端口。原来的 dev 模式改为加 `--dev` 才启用。
- skill 目录名与 `SKILL.md` 的 `name` 统一为小写 `gtm`（原 `gtm-bidding-prototype`），符合 Kiro 对 skill 名称的要求，可在 `/` 菜单中选用；内部路径引用同步更新。
### 修复
- dev 模式下 `gtm-*.vue` 等源文件名会被浏览器内容拦截器拦截（`ERR_BLOCKED_BY_CONTENT_BLOCKER`），导致页面空白；默认静态版不再受影响，文档补充了排查说明。

## v1.0.0 · 2026-12-29
### 新增
- 首次发布到 HisenseUED：GTM 竞价策略助手前端原型 skill，含 Vue 3 monorepo 模板（PC + 移动端 + shared）、设计规范文档、脚手架 / 预览 / 同步脚本。
### 调整
- 按公开仓库处理内网信息：`.npmrc` 不再含内网 npm 源（改为 `.npmrc.example` 占位）；本地代理默认地址、SSO 地址、系统编码和菜单编码改为占位值。
- 发布前脱敏：源码文件头注释里的作者姓名和邮箱统一改为 GTM；单测报告上传地址改为环境变量 `UT_UPLOAD_URL`；`sync-template.sh` 不再写死本机路径。
