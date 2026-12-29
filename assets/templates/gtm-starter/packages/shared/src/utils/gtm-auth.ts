/*
 * @Description: msc-front 登录态复用（与 detailgen 独立前端一致）
 *   入口：msc-front 菜单权限校验通过后 window.location.href = '/<appCode>/' 整页跳转，Nginx 同域转发
 *   同域同标签页 → 直接复用 msc-front 写入的 sessionStorage / localStorage / Cookie
 *   存储键与请求头约定对齐 msc-front src/permission.ts、src/utils/request.ts
 *
 *   跨域部署（GTM 与 msc-front 域名不同）：sessionStorage / localStorage 不共享，
 *   msc-front 整页跳转时通过 URL 参数携带 pangeaToken、tenCode、tenFlag、envCode（见 msc-front src/utils/standalone-app.ts），
 *   本文件在入口读取后写入本域存储并清除 URL 参数
 */
import { GTM_MENU_CODE } from '../constants/gtm';
import { EQtEvent, QT_LOGIN_PAGE_TITLE } from '../constants/tracking';
import { trackPageView } from './tracking';

// msc-front 存储键
export const MSC_STORAGE_KEYS = {
  token: 'Access-Token', // sessionStorage：登录 token
  cookieToken: 'pangeaToken', // Cookie / URL 参数：登录 token
  menuCode: 'turnToMenuCode', // sessionStorage：当前菜单编码
  tenCode: 'tenCode', // sessionStorage：租户编码
  tenFlag: 'tenFlag', // sessionStorage：是否开启租户
  envCode: 'envCode', // localStorage：环境编码
  revokedToken: 'gtm_revoked_token', // sessionStorage：本标签页已退出登录的 token（防止同域 Cookie 里的旧 token 被同步回来）
} as const;

/**
 * 取出并从地址栏移除 URL 参数（兼容 hash 路由前的 search 与 hash 内的 query）
 * @param {string} key 参数名
 * @returns {string} 参数值，不存在为空字符串
 */
export function takeUrlParam(key: string): string {
  const url = new URL(window.location.href);
  let value = url.searchParams.get(key) || '';
  if (value) {
    url.searchParams.delete(key);
  }
  // hash 路由：#/path?key=value
  const [hashPath, hashQuery = ''] = url.hash.split('?');
  const hashParams = new URLSearchParams(hashQuery);
  if (hashParams.has(key)) {
    value = value || hashParams.get(key) || '';
    hashParams.delete(key);
    const rest = hashParams.toString();
    url.hash = rest ? `${hashPath}?${rest}` : hashPath;
  }
  if (value) {
    window.history.replaceState(window.history.state, '', url.toString());
  }
  return value;
}

/**
 * 写入登录 token
 * @param {string} token msc token
 */
export function setMscToken(token: string): void {
  sessionStorage.setItem(MSC_STORAGE_KEYS.token, token);
  // 拿到与已退出 token 不同的新 token：已重新登录，解除退出标记
  if (token !== sessionStorage.getItem(MSC_STORAGE_KEYS.revokedToken)) {
    sessionStorage.removeItem(MSC_STORAGE_KEYS.revokedToken);
  }
}

// msc-front 登录页地址：同域部署用相对路径 /login；跨域部署需配置完整地址（见 VITE_MSC_LOGIN_URL 注释）
// 注：当前系统为 SSO 登录模式，业务码 302 由 redirectToSso() 使用后端下发的完整 SSO 地址跳转，不经过这里；
//     此地址仅用于 HTTP 401（token 失效）时的兜底跳转
export const MSC_LOGIN_URL = import.meta.env.VITE_MSC_LOGIN_URL || '/login';

/**
 * 读取 Cookie
 * @param {string} key 键
 * @returns {string} 值，不存在为空字符串
 */
export function getCookieValue(key: string): string {
  const prefix = `${encodeURIComponent(key)}=`;
  const item = document.cookie.split('; ').find((part) => part.startsWith(prefix));
  return item ? decodeURIComponent(item.slice(prefix.length)) : '';
}

/**
 * 删除 Cookie（当前路径与根路径）
 * @param {string} key 键
 */
function removeCookie(key: string): void {
  const expires = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';
  const name = encodeURIComponent(key);
  // 域名：当前主机（host-only）及各级父域（带 / 不带前导点），msc 写入的 Cookie 可能带 Domain 属性
  const hostParts = window.location.hostname.split('.');
  const domains = [''];
  for (let i = 0; i < hostParts.length - 1; i++) {
    const domain = hostParts.slice(i).join('.');
    domains.push(`; domain=${domain}`, `; domain=.${domain}`);
  }
  // 路径：根路径与当前应用路径（如 /gtm）
  const appPath = window.location.pathname.replace(/\/[^/]*$/, '') || '/';
  const paths = Array.from(new Set(['/', appPath]));
  domains.forEach((domain) => {
    paths.forEach((path) => {
      document.cookie = `${name}=; ${expires}; path=${path}${domain}`;
    });
    document.cookie = `${name}=; ${expires}${domain}`;
  });
}

/**
 * 同步 token：URL 参数 pangeaToken → sessionStorage（并清除 URL 参数）；Cookie 与会话不一致时以 Cookie 为准
 * 逻辑与 msc-front setToken 一致；URL 参数方式也用于本地开发跨端口携带 token
 */
export function syncMscToken(): void {
  const urlToken = takeUrlParam(MSC_STORAGE_KEYS.cookieToken);
  if (urlToken) {
    setMscToken(urlToken);
    removeCookie(MSC_STORAGE_KEYS.cookieToken);
  }
  const cookieToken = getCookieValue(MSC_STORAGE_KEYS.cookieToken);
  // 跳过已退出的旧 token：同域另一个页签 / 删不掉的 Cookie 里的旧 token 不能重新登录进来
  if (
    cookieToken &&
    cookieToken !== sessionStorage.getItem(MSC_STORAGE_KEYS.revokedToken) &&
    cookieToken !== sessionStorage.getItem(MSC_STORAGE_KEYS.token)
  ) {
    setMscToken(cookieToken);
  }
  syncMscContext();
}

/**
 * 同步 msc-front 跨域跳转携带的租户与环境信息（URL 参数 → 本域存储，并清除 URL 参数）
 * 同域跳转时无这些参数，沿用 msc-front 写入的存储值，不受影响
 */
function syncMscContext(): void {
  const tenCode = takeUrlParam(MSC_STORAGE_KEYS.tenCode);
  if (tenCode) {
    sessionStorage.setItem(MSC_STORAGE_KEYS.tenCode, tenCode);
  }
  const tenFlag = takeUrlParam(MSC_STORAGE_KEYS.tenFlag);
  if (tenFlag) {
    sessionStorage.setItem(MSC_STORAGE_KEYS.tenFlag, tenFlag);
  }
  const envCode = takeUrlParam(MSC_STORAGE_KEYS.envCode);
  if (envCode) {
    localStorage.setItem(MSC_STORAGE_KEYS.envCode, envCode);
  }
}

/**
 * 获取当前 token
 * @returns {string} token，未登录为空字符串
 */
export function getMscToken(): string {
  return sessionStorage.getItem(MSC_STORAGE_KEYS.token) || '';
}

/**
 * 构建 msc 网关通用请求头（对齐 msc-front request.ts 请求拦截）
 * @returns {Record<string, string>} 请求头
 */
export function buildMscHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    systemName: import.meta.env.VITE_MSC_SYSTEM_NAME || 'L0000',
    envCode: localStorage.getItem(MSC_STORAGE_KEYS.envCode) || import.meta.env.VITE_MSC_ENV_CODE || 'dev',
    time_zone: getCookieValue('time_zone') || 'Asia/Shanghai',
  };
  const token = getMscToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    headers.token = token;
  }
  // 菜单编码：同域进入时沿用 msc-front 写入的值；跨域跳转不会携带，使用 GTM 菜单编码兜底
  headers.menuCode = sessionStorage.getItem(MSC_STORAGE_KEYS.menuCode) || GTM_MENU_CODE;
  const language = getCookieValue('default_language');
  if (language) {
    headers.default_language = language;
  }
  if (import.meta.env.VITE_MSC_IS_TEN !== 'false') {
    headers.tenCode = sessionStorage.getItem(MSC_STORAGE_KEYS.tenCode) || '';
    headers.tenFlag = sessionStorage.getItem(MSC_STORAGE_KEYS.tenFlag) || 'false';
  }
  const currentId = getCookieValue('current-id');
  if (currentId) {
    headers['current-id'] = currentId;
  }
  return headers;
}

// 退出登录阶段：
//   idle        未退出
//   pending     退出中（请求 SSO 退出地址），禁止进入 msc 登录页
//   navigating  已确定退出地址并跳转中，另禁止其他请求触发的 SSO 跳转覆盖退出地址
export type LogoutPhase = 'idle' | 'pending' | 'navigating';
let logoutPhase: LogoutPhase = 'idle';

// 是否已发起 SSO 登录跳转（页面随后整页跳转，无需复位）
let isSsoNavigating = false;

/**
 * 设置退出登录阶段（页面随后会整页跳转，无需复位）
 * @param {LogoutPhase} phase 阶段
 */
export function setLogoutPhase(phase: LogoutPhase): void {
  logoutPhase = phase;
}

/**
 * 跳转 msc-front 登录（401 / 无 token）
 * 本地开发无同域 msc-front 登录页，仅提示不跳转，避免死循环
 */
export function redirectToMscLogin(): void {
  // 设计演示模式：不跳转登录
  if (import.meta.env.VITE_GTM_DEMO === 'true') {
    return;
  }
  // 退出登录期间任何情况都不进入 msc 登录页（避免 401 等并发请求覆盖 SSO 退出跳转）
  if (logoutPhase !== 'idle') {
    return;
  }
  // 已发起 SSO 跳转：并发请求的 401 不得覆盖（页面加载时 302 与 401 响应先后不定，后到的整页跳转会覆盖先到的）
  if (isSsoNavigating) {
    return;
  }
  // 已退出登录后（如退出后回到 GTM，旧 token 又被同步回来）：清掉旧 token 并刷新，
  // 无 token 时后端返回 302，由请求层跳转 SSO；没有 token 则无需处理，避免刷新死循环
  if (sessionStorage.getItem(MSC_STORAGE_KEYS.revokedToken)) {
    const hasToken = Boolean(sessionStorage.getItem(MSC_STORAGE_KEYS.token));
    clearMscLoginState();
    if (hasToken) {
      window.location.reload();
    }
    return;
  }
  // SSO 登录模式：401 说明携带了失效 token（sessionStorage / Cookie 里的旧 token），
  // 清掉后刷新，无 token 时后端返回 302，由请求层跳转 SSO，而不是进入 msc 本地登录页
  if (!import.meta.env.DEV && (import.meta.env.VITE_MSC_LOGIN_TYPE || 'sso') === 'sso') {
    const hasToken = Boolean(getMscToken() || getCookieValue(MSC_STORAGE_KEYS.cookieToken));
    clearMscLoginState();
    // 无 token 仍 401 时不再刷新，避免死循环
    if (hasToken) {
      window.location.reload();
    }
    return;
  }
  sessionStorage.removeItem(MSC_STORAGE_KEYS.token);
  if (import.meta.env.DEV) {
    console.warn(
      `[gtm-auth] 未登录：本地开发请在地址栏追加 ?pangeaToken=<${MSC_LOGIN_URL.startsWith('http') ? '从 ' + MSC_LOGIN_URL.replace(/\/login$/, '') : 'msc-front'} 登录后的 Access-Token>`,
    );
    return;
  }
  window.location.href = MSC_LOGIN_URL;
}

/**
 * SSO 重登防循环
 *
 * 背景：GTM 独立域名（如 gtmdev）没有自己的 SSO 会话，SSO 的 cookie 种在 msc 域下，
 *   gtmdev 跨域读不到。直接打开 gtm 时链路为：
 *     infoPerformance(302) → redirectToSso → /auth SSO 授权 → SSO 认为未登录 → 302 回跳 /gtm
 *     → 仍无 token → infoPerformance(302) → … 无限循环，疯狂刷 infoPerformance 卡死浏览器。
 *
 * 机制：redirectToSso 跳转前记时间戳；跳回来若仍未登录再次触发 redirectToSso，
 *   距上次 < COOLDOWN（SSO 那圈纯 302，毫秒级回来）→ 判定为循环，阻止再跳并提示，
 *   由 startMscAuth 兜底（返回 false，页面内按模块提示）。
 *   sessionStorage 跨同源整页跳转保留，COOLDOWN 后自然过期，不影响后续正常登录。
 *
 * 注：从 msc 工作台带 token 整页跳入时，infoPerformance 直接成功，不会走到 redirectToSso，
 *   因此本机制只在"直接打开 GTM 独立域名"的异常场景生效，不影响正常链路。
 */
const SSO_RELOGIN_KEY = 'gtm_sso_relogin_ts';
const SSO_RELOGIN_COOLDOWN = 30000;

/**
 * 检测 SSO 重登循环：距上次跳转 < COOLDOWN → true（应阻止重登）；命中后清时间戳
 * @returns {boolean} 是否处于重登循环中
 */
function isSsoReloginLoop(): boolean {
  const last = Number(sessionStorage.getItem(SSO_RELOGIN_KEY) || 0);
  if (last && Date.now() - last < SSO_RELOGIN_COOLDOWN) {
    sessionStorage.removeItem(SSO_RELOGIN_KEY);
    return true;
  }
  return false;
}

/**
 * 清除 SSO 重登防循环标记：登录态校验成功、主动退出时调用
 * 否则 SSO 登录后 30s 内退出，会被误判为重登循环而停止跳转 SSO
 */
export function clearSsoReloginMark(): void {
  sessionStorage.removeItem(SSO_RELOGIN_KEY);
}

/**
 * 清除本地登录态：sessionStorage token + Cookie pangeaToken + SSO 重登标记
 * Cookie 不清会在下次进入时被 syncMscToken 重新同步回 sessionStorage，导致带失效 token 请求
 */
export function clearMscLoginState(): void {
  // 记下被退出的 token（会话或 Cookie 中的），之后同步 Cookie 时跳过它
  const revoked = sessionStorage.getItem(MSC_STORAGE_KEYS.token) || getCookieValue(MSC_STORAGE_KEYS.cookieToken);
  if (revoked) {
    sessionStorage.setItem(MSC_STORAGE_KEYS.revokedToken, revoked);
  }
  sessionStorage.removeItem(MSC_STORAGE_KEYS.token);
  removeCookie(MSC_STORAGE_KEYS.cookieToken);
  clearSsoReloginMark();
}

/**
 * 业务码 302：跳转后端下发的 SSO 地址（对齐 msc-front requestReutrnData）
 * 一次会话窗口内只跳一次 SSO，跳回来仍未登录则停下来提示，避免无限刷新卡死
 * @param {unknown} redirect 后端 data 字段
 */
export function redirectToSso(redirect: unknown): void {
  // 设计演示模式：不跳转登录
  if (import.meta.env.VITE_GTM_DEMO === 'true') {
    return;
  }
  // 已确定退出地址并跳转中：其他请求的 302 不得覆盖退出跳转
  if (logoutPhase === 'navigating') {
    return;
  }
  // 跳回来仍未登录又触发 SSO → 判定为跨域会话导致的循环，停下来由调用方兜底提示
  if (isSsoReloginLoop()) {
    console.warn('[gtm-auth] 检测到 SSO 重登循环，已停止跳转。请从 msc 工作台进入 GTM。');
    return;
  }
  // 与 msc-front requestReutrnData 一致：后端下发什么地址就跳什么地址（不限定 http 开头，相对地址 / 无协议地址同样跳转）
  if (typeof redirect === 'string' && redirect.trim()) {
    // 跳转前打标记：SSO 那圈毫秒级回来，若回来仍未登录再次进入本函数即命中 isSsoReloginLoop
    sessionStorage.setItem(SSO_RELOGIN_KEY, String(Date.now()));
    isSsoNavigating = true;
    // 埋点：进入登录页（GTM 无独立登录页，以跳转 SSO 登录作为登录页浏览）
    trackPageView({ page_name: EQtEvent.LoginPage, page_title: QT_LOGIN_PAGE_TITLE });
    window.location.replace(redirect.trim());
    return;
  }
  // 退出登录中未下发地址：刷新页面，由后端 302 带回 SSO 地址（不进入 msc 登录页）
  if (logoutPhase !== 'idle') {
    window.location.reload();
    return;
  }
  // 后端未下发跳转地址：兜底回 msc 登录页
  console.warn('[gtm-auth] 业务码 302 未返回 SSO 地址，回 msc 登录页', redirect);
  redirectToMscLogin();
}
