/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GLOB_APP_PWA: string;
  readonly VITE_AI_APP_API_URL: string;
  /** GTM 业务接口 mock 开关：'false' 关闭 mock 走真实接口，其他值（含未配置）启用前端 mock */
  readonly VITE_GTM_USE_MOCK: string;
  /** 设计演示模式：不登录、不跳转，接口全部返回浏览器内演示数据 */
  readonly VITE_GTM_DEMO: string;
  /** GTM 部署子路径，需与 msc-front 菜单 appCode 及 Nginx location 一致，默认 /gtm/ */
  readonly VITE_GTM_PUBLIC_PATH: string;
  /** 本地开发 /api 代理目标（msc 网关） */
  readonly VITE_MSC_GATEWAY: string;
  /** 本地开发 GTM 后端接口（/gtm/gtm-backed/**）代理目标 */
  readonly VITE_GTM_GATEWAY: string;
    /**
   * msc-front 登录页地址：仅用于 HTTP 401（token 失效）兜底跳转
   * - 同域部署：默认 /login
   * - 跨域部署：必须填完整地址，如 http://msc.example.com/login
   * - 系统为 SSO 登录，正常未登录走业务码 302（redirectToSso 使用后端下发地址），不受此项影响
   */
  readonly VITE_MSC_LOGIN_URL: string;
  /** msc 请求头 systemName，默认 L0000 */
  readonly VITE_MSC_SYSTEM_NAME: string;
  /** msc 请求头 envCode 兜底值（优先读 localStorage.envCode） */
  readonly VITE_MSC_ENV_CODE: string;
  /** 是否携带租户请求头 tenCode/tenFlag，默认开启 */
  readonly VITE_MSC_IS_TEN: string;
  /** GTM 移动端部署子路径，默认 <VITE_GTM_PUBLIC_PATH>m/ */
  readonly VITE_GTM_MOBILE_PATH: string;
  /** 本地开发：移动端地址（跨端口跳转用） */
  readonly VITE_GTM_MOBILE_DEV_URL: string;
  /** 本地开发：PC 端地址（跨端口跳转用） */
  readonly VITE_GTM_WEB_DEV_URL: string;
  /** QuickTracking 埋点开关：'true' 开启，其他值（含未配置）关闭 */
  readonly VITE_GTM_QT_ENABLE: string;
  /** QuickTracking 应用 appKey */
  readonly VITE_GTM_QT_APPKEY: string;
  /** QuickTracking 收数域名 */
  readonly VITE_GTM_QT_DOMAIN: string;
  /** QuickTracking 调试模式：'true' 开启 */
  readonly VITE_GTM_QT_DEBUG: string;
}
