import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper';
import {
  clearStandaloneStorage,
  parseStandaloneParams,
  redirectTo403,
  updateUrlWorkspaceProject,
} from '@chatbi/shared/composables/useStandalone';
import { initAgentAuth } from '@chatbi/shared/composables/useCheckAuth';
import { useQiankunStore } from '@chatbi/shared/store/modules/qiankun/index';
import { useUserStore } from '@chatbi/shared/store/modules/user/index';
import { useWorkspaceStore } from '@chatbi/shared/store';
import { backendLogout, getUserInfo } from '@chatbi/shared/api/sso';

/** SSO 配置（由 public/config.js 中的 window.chatBIConfigs.sso 注入） */
export interface SsoConfig {
  /** OAuth2.0 authorize endpoint，含 {callbackUrl} 占位符 */
  authorizeUrl: string;
  /** SSO 单点登出 URL，含 {callbackUrl} 占位符 */
  logoutUrl: string;
}

/**
 * 读取 SSO 配置（从 chatBIConfigs.sso）
 *
 * 配置缺失时返回 null，由调用方决定兜底（跳 403 等）。
 */
export function getSsoConfig(): SsoConfig | null {
  const raw = (qiankunWindow.chatBIConfigs as any)?.sso;
  if (!raw || !raw.authorizeUrl) return null;
  return {
    authorizeUrl: raw.authorizeUrl,
    logoutUrl: raw.logoutUrl || '',
  };
}

/**
 * 拼接 SSO 登录跳转 URL
 *
 * 方案一（后端登录入口）：前端不直接跳 SSO authorize，而是跳后端 /auth/sso/login，
 * 由后端生成 state 并存 session/redis，然后 302 到 SSO。回调时后端校验 state 防 CSRF，
 * 校验通过后取出 redirectUrl 再 302 回前端。
 *
 * 模板占位符：{callbackUrl} 替换为前端回调地址（如 https://xxx/#/loginCheck?from=sso）
 * 实际拼接结果形如：/auth/sso/login?redirectUrl=https%3A%2F%2Fxxx%2F%23%2FloginCheck%3Ffrom%3Dsso
 */
export function buildAuthorizeUrl(authorizeUrlTemplate: string, callbackUrl: string): string {
  return authorizeUrlTemplate.replace(/\{callbackUrl\}/g, encodeURIComponent(callbackUrl));
}

/**
 * SSO 重登防循环
 *
 * 背景：SSO 回来后若业务 cookie 仍失效（后端 callback 未正确写 cookie），会形成
 *   startSsoApp→SSO→loginCheck→探活401→redirectToSsoAuthorize→SSO… 无限循环。
 *
 * 机制：startSsoApp / redirectToSsoAuthorize 跳转前 markSsoRelogin 记时间戳；
 * 若距上次 < COOLDOWN（SSO 回来后又立即触发重登）→ isSsoReloginLoop 返回 true，阻止重登，
 * 由调用方兜底（handleUnauthorized 跳 403 / LoginCheck 显示失败态）。
 * sessionStorage 跨同源页面保留（SSO 回调中转、业务页都在同源），COOLDOWN 后自然过期。
 */
const SSO_RELOGIN_KEY = 'chatbi_sso_relogin_ts';
const SSO_RELOGIN_COOLDOWN = 30000;

/** 标记一次 SSO 重登尝试（跳转前调用） */
export function markSsoRelogin(): void {
  sessionStorage.setItem(SSO_RELOGIN_KEY, String(Date.now()));
}

/** 检测 SSO 重登循环：距上次重登 < COOLDOWN → true（应阻止重登）；命中后清时间戳 */
export function isSsoReloginLoop(): boolean {
  const lastRelogin = Number(sessionStorage.getItem(SSO_RELOGIN_KEY) || 0);
  if (lastRelogin && Date.now() - lastRelogin < SSO_RELOGIN_COOLDOWN) {
    sessionStorage.removeItem(SSO_RELOGIN_KEY);
    return true;
  }
  return false;
}

/**
 * SSO 登录启动入口
 *
 * 方案一（后端登录入口）：前端跳后端 /auth/sso/login?redirectUrl=xxx，后端生成 state 并 302 到 SSO。
 * SSO 登录成功后回调后端 callback → 后端校验 state → 取 redirectUrl → 302 回前端 loginCheck。
 *
 * @param redirect 可选，登录后回跳的目标 hash 路由（透传到 loginCheck 回调的 redirect 参数）
 * @returns true 表示已发起跳转；false 表示配置缺失或检测到重登循环，由调用方兜底（跳 403 等）
 */
export async function startSsoApp(redirect?: string): Promise<boolean> {
  const config = getSsoConfig();
  if (!config) {
    console.error('[sso] SSO_CONFIG_MISSING — chatBIConfigs.sso 未配置或缺少 authorizeUrl');
    return false;
  }

  // 注：防循环（isSsoReloginLoop/markSsoRelogin）由重登入口负责（handleUnauthorized/redirectToSsoAuthorize），
  // startSsoApp 也用于首次登录（main.ts），不应在此标记——否则登录后 30s 内业务页首次 401 会被误判循环跳 403
  const redirectPart = redirect ? `&redirect=${redirect}` : '';
  const callbackUrl = `${window.location.origin}${window.location.pathname}#/loginCheck?from=sso${redirectPart}`;
  const finalUrl = buildAuthorizeUrl(config.authorizeUrl, callbackUrl);

  console.log('[sso] startSsoApp → redirecting to SSO authorize');
  window.location.replace(finalUrl);
  return true;
}

/**
 * SSO 登录后逻辑（SSO 回调中转页 / dev 复用）
 *
 * 假设业务 cookie 已就绪（SSO 由后端 callback 写入 HttpOnly，dev 由环境注入），
 * 完成以下流程并写入 store，使应用进入"SSO 已登录"状态：
 *   1. getUserInfo 验证 cookie + 拿 userName
 *   2. initAgentAuth 拉菜单/功能权限
 *   3. loadWorkspaceList + validateAndAutoSelect + switchWorkspaceProject（自动选定默认项目）
 *      + updateUrlWorkspaceProject（回写 URL，保证刷新幂等）
 *   4. loadStandaloneStore({ workspaceId, wsProjectId, baseInfo, standaloneReady })
 *
 * @throws 'userInfo_failed' cookie 未生效（调用方可重新发起 SSO）
 * @throws 'no_userName' userInfo 返回缺 userName
 * @throws 'noPermission' 用户无任何可用项目（无 workspace 或所有 workspace 无项目）→ 跳 403
 */
export async function completeSsoLogin(): Promise<void> {
  // 1. userInfo 验证 cookie + 拿 userName
  const res: any = await getUserInfo();
  if (res?.status !== 0 && res?.code !== 200) {
    throw new Error('userInfo_failed');
  }
  const userName: string = res?.data?.userName || res?.data?.attributes?.user_name || '';
  if (!userName) throw new Error('no_userName');

  // 1.1 立刻写入 baseInfo（确保即使后续步骤失败，用户名也能显示）
  const { loadStandaloneStore } = useQiankunStore();
  loadStandaloneStore({
    baseInfo: { username: userName },
  });

  // 2. 拉菜单/功能权限
  await initAgentAuth();

  // 3. workspace 列表 + 切换到目标项目（更新 cookie）
  const workspaceStore = useWorkspaceStore();
  await workspaceStore.loadWorkspaceList();
  const urlParams = parseStandaloneParams();
  const selection = workspaceStore.validateAndAutoSelect(urlParams.workspaceId, urlParams.wsProjectId);
  if (workspaceStore.state.workspaceList.length === 0 || !selection.workspaceId) {
    throw new Error('noPermission');
  }
  await workspaceStore.switchWorkspaceProject({
    workspaceId: selection.workspaceId,
    projectId: selection.projectId,
  });

  // 3.1 回写 URL
  updateUrlWorkspaceProject(
    String(selection.workspaceId),
    String(selection.projectId),
  );

  // 4. 补全 store 剩余字段，进入 SSO 已登录状态
  loadStandaloneStore({
    workspaceId: String(selection.workspaceId),
    wsProjectId: String(selection.projectId),
    standaloneReady: true,
  });
  console.log('[sso] completeSsoLogin success', {
    userName,
    workspaceId: selection.workspaceId,
    wsProjectId: selection.projectId,
  });
}

/**
 * SSO 登出（单点登出 + nginx /logout 中转触发重新登录）
 *
 * logoutUrl 配置：redirect_url 写死后端 nginx /logout 端点（简单 URL，无 state，无占位符）。
 * SSO logout 接口不接受 state，前端回调（loginCheck）由 nginx /logout 写死处理。
 *
 * 流程：
 *   1. 调后端 /user/logout 清业务 session（失败不阻塞）
 *   2. 清 localStorage 残留的独立模式 token
 *   3. 重置 useUserStore + useQiankunStore
 *   4. 直接跳 sso.logoutUrl（redirect_url=nginx/logout）
 *        SSO 清全局 session → 302 到 nginx /logout
 *        → nginx /logout 写死 302 到 SSO authorize（state=encode(loginCheck)，nginx 配置）
 *        → 用户重新登录 → 后端 callback → 302 到 loginCheck → completeSsoLogin → 业务页
 *   前端跳转后即结束，后续 SSO/nginx/后端 callback 自动处理。
 *
 * 即使后端 logout 接口失败，仍执行前端清理与跳转（最大努力清后端 session）。
 */
export async function ssoLogout(): Promise<void> {
  const config = getSsoConfig();

  // 1. 调后端清 session（失败不阻塞）
  try {
    await backendLogout();
  } catch (err) {
    console.error('[sso] backendLogout failed (will continue with frontend cleanup)', err);
  }

  // 2. 清 localStorage 残留的独立模式 token
  clearStandaloneStorage();

  // 3. 重置 store
  try {
    const userStore = useUserStore();
    userStore.resetUserInfo();
    const { loadStandaloneStore } = useQiankunStore();
    loadStandaloneStore({
      standaloneReady: false,
      baseInfo: {},
      userAgentAuthList: { menus: [], functions: [] },
      workspaceId: '',
      wsProjectId: 0,
    });
  } catch (err) {
    console.error('[sso] reset store failed', err);
  }

  // 4. 直接跳 sso.logoutUrl（redirect_url 写死 nginx /logout，无 state 无占位符）
  // 后续由 SSO 清 session → nginx /logout 中转 → authorize 重新登录 → 后端 callback → loginCheck
  if (!config || !config.logoutUrl) {
    console.error('[sso] logoutUrl not configured, redirect to 403');
    // 配置缺失跳 403，MUST NOT reload：
    // reload 重载业务页 → 业务请求 401 → handleUnauthorized SSO 分流又调 ssoLogout → 死循环
    redirectTo403({ reason: 'default', errorMsg: 'SSO_CONFIG_MISSING' });
    return;
  }
  window.location.href = config.logoutUrl;
}
