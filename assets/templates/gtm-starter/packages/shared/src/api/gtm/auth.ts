/*
 * @Description: GTM 退出登录接口（对齐 msc-front store/pangea/user.ts 的 logout / logoutSso）
 */
import { clearMscLoginState, clearSsoReloginMark, getMscToken, setLogoutPhase } from '../../utils/gtm-auth';
import { gtmRequest, unwrap } from './request';

// 登录方式：默认 SSO（与 msc-front VITE_LOGIN_TYPE 一致），配置为 local 时走本地账号登录退出
const LOGIN_TYPE = import.meta.env.VITE_MSC_LOGIN_TYPE || 'sso';

/**
 * SSO 退出：请求 ssoLogout 获取 SSO 退出地址后整页跳转
 * 接口失败时清除登录态并刷新：无 token 进入时后端返回 302，由请求层跳转 SSO 登录页
 * @returns {Promise<void>} 完成
 */
async function logoutSso(): Promise<void> {
  // 先清重登标记：避免 SSO 登录后 30s 内退出，302 跳转被防循环逻辑拦截
  clearSsoReloginMark();
  try {
    // 与 msc-front 保持一致：redirectUrl 先 encodeURIComponent 再作为 params 传递
    const url = await unwrap(
      gtmRequest<string>({
        url: '/gtm/msc/auth/token/ssoLogout',
        method: 'get',
        params: { redirectUrl: encodeURIComponent(window.location.href) },
      }),
    );
    // 进入跳转阶段：之后其他请求的 401 / 302 都不得覆盖本次跳转
    setLogoutPhase('navigating');
    clearMscLoginState();
    window.location.href = url;
  } catch (error) {
    setLogoutPhase('navigating');
    // 业务码 302：请求层已跳转 SSO，这里只清除本地登录态
    clearMscLoginState();
    if (!(error instanceof Error && error.message === '302')) {
      // 其他失败：刷新页面，无 token 时后端返回 302，由请求层跳转 SSO
      window.location.reload();
    }
  }
}

/**
 * 退出登录
 * 退出走 msc 登录态，与 GTM 业务 mock 开关（VITE_GTM_USE_MOCK）无关。
 * 任何情况都不进入 msc 登录页：退出期间 redirectToMscLogin 被禁用（401 等并发请求不会覆盖跳转）
 * - 本地开发且无 token（mock 用户）：不跳转
 * - SSO：清除 sessionStorage + Cookie 中的 token 后跳转 SSO 退出地址；无 token 时后端返回 302，由请求层跳转 SSO
 * - 本地账号：请求 logout 注销 token，无论成功与否都清除登录态并刷新，由后端 302 跳转 SSO
 * @returns {Promise<void>} 完成
 */
export async function logoutApi(): Promise<void> {
  if (!getMscToken() && import.meta.env.DEV) {
    return;
  }
  setLogoutPhase('pending');
  if (LOGIN_TYPE === 'sso') {
    await logoutSso();
    return;
  }
  try {
    await gtmRequest<null>({ url: '/gtm/msc/auth/token/logout', method: 'delete' });
  } finally {
    setLogoutPhase('navigating');
    clearMscLoginState();
    window.location.reload();
  }
}
