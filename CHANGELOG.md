# gtm-bidding-prototype · CHANGELOG

## v1.0.0 · 2026-12-29
### 新增
- 首次发布到 HisenseUED：GTM 竞价策略助手前端原型 skill，含 Vue 3 monorepo 模板（PC + 移动端 + shared）、设计规范文档、脚手架 / 预览 / 同步脚本。
### 调整
- 按公开仓库处理内网信息：`.npmrc` 不再含内网 npm 源（改为 `.npmrc.example` 占位）；本地代理默认地址、SSO 地址、系统编码和菜单编码改为占位值。
- 发布前脱敏：源码文件头注释里的作者姓名和邮箱统一改为 GTM；单测报告上传地址改为环境变量 `UT_UPLOAD_URL`；`sync-template.sh` 不再写死本机路径。
