import { useQiankunStore } from '../store/modules/qiankun/index';
import { abiAccessTokenLogin } from '../api/standalone';
import { initAgentAuth } from './useCheckAuth';
import { fimaSystem, isFinancialAI } from '../constants/config';

export interface StandaloneParams {
  workspaceId: string;
  wsProjectId: string;
  token: string;
  source: string;
}

const STANDALONE_TOKEN_KEY = 'chatbi_standalone_token';

/**
 * 清除 localStorage 中独立模式残留的 token（登出 / 401 场景）
 *
 * - chatbi_standalone_token：URL token 模式刷新兜底
 */
export const clearStandaloneStorage = (): void => {
  try {
    localStorage.removeItem(STANDALONE_TOKEN_KEY);
  } catch (err) {
    console.warn('[standalone] failed to remove localStorage key', err);
  }
};

/**
 * 从 URL search 参数中提取 workspaceId、wsProjectId、token
 * token 优先从 localStorage 读取（页面刷新兜底），URL 中有 token 则写入 localStorage
 */
export function parseStandaloneParams(): StandaloneParams {
  const searchParams = new URLSearchParams(window.location.search);
  const urlToken = (searchParams.get('token') || '').replace(/ /g, '+');

  if (urlToken) {
    localStorage.setItem(STANDALONE_TOKEN_KEY, urlToken);
  }

  const params: StandaloneParams = {
    workspaceId: searchParams.get('workspaceId') || '',
    wsProjectId: searchParams.get('wsProjectId') || '',
    token: urlToken || localStorage.getItem(STANDALONE_TOKEN_KEY) || '',
    source: searchParams.get('source') || '',
  };

  const isDev = process.env.NODE_ENV === 'development';

  if (!isDev && searchParams.has('token')) {
    searchParams.delete('token');
    const remaining = searchParams.toString();
    const newSearch = remaining ? `?${remaining}` : '';
    const newUrl = `${window.location.pathname}${newSearch}${window.location.hash}`;
    window.history.replaceState(null, '', newUrl);
  }

  return params;
}

/**
 * 更新 URL 中的 workspaceId/wsProjectId 参数（replaceState，不触发导航）
 *
 * 用于启动流程选定项目后回写 URL，保证 URL 始终反映用户实际所处的项目上下文
 * （刷新幂等：下次 parseStandaloneParams 读到的值与 cookie/store 一致）。
 * 切换项目场景由 SwitchProjectModal 自行 replaceState + reload，不复用此函数。
 */
export function updateUrlWorkspaceProject(workspaceId: string, projectId: string): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.set('workspaceId', workspaceId);
  url.searchParams.set('wsProjectId', projectId);
  window.history.replaceState({}, '', url.toString());
}

export function validateStandaloneParams(params: StandaloneParams): boolean {
  return !!(params.workspaceId && params.wsProjectId && params.token);
}

export async function standaloneLogin(params: StandaloneParams): Promise<Record<string, any> | null> {
  try {
    const res: any = await abiAccessTokenLogin({
      workspaceId: Number(params.workspaceId),
      projectId: Number(params.wsProjectId),
      userId: params.token,
      sourceSystem: isFinancialAI ? fimaSystem : undefined,
    });
    console.log('[standalone] 免密登录请求:', res);
    if (res.status === 0) {
      console.log('[standalone] 免密登录成功');
      return res.data || {};
    }
    console.error('[standalone] 免密登录失败:', res.message);
    return null;
  } catch (error) {
    console.error('[standalone] 免密登录请求异常:', error);
    return null;
  }
}

export async function initStandaloneAuth(params: StandaloneParams, extraData?: Record<string, any>): Promise<void> {
  // 恢复迁移前副作用：触发 queryUserMenus 写入 qiankunStore.state.userAgentAuthList，
  // 否则 standalone 模式下 checkAuth 永远返回 false，相关权限功能静默禁用
  await initAgentAuth();
  const { loadStandaloneStore } = useQiankunStore();
  loadStandaloneStore({
    workspaceId: params.workspaceId,
    wsProjectId: params.wsProjectId,
    standaloneReady: true,
    ...extraData,
  });
}

/**
 * 跳转 403 页面 — callback is injected by consumption side (main.ts)
 * Web 端: redirectTo403 callback → router.push({ name: '403', query: { reason, errorMsg } })
 * Mobile 端: no redirect, App.vue handles error display internally
 */
export interface RedirectOptions {
  reason?: 'sso' | 'feishu' | 'token' | 'forbidden' | 'noPermission' | 'default';
  errorMsg?: string;
}

let _redirectTo403Callback: ((options?: RedirectOptions) => void) | null = null;

export function setRedirectTo403Callback(cb: (options?: RedirectOptions) => void) {
  _redirectTo403Callback = cb;
}

export function redirectTo403(options?: RedirectOptions): void {
  if (!_redirectTo403Callback) {
    console.error('[standalone] redirectTo403 callback not registered');
    return;
  }
  _redirectTo403Callback(options);
}

/**
 * 独立模式启动流程
 * 1. 解析并校验 URL 参数
 * 2. 免密登录
 * 3. 获取权限菜单
 * 4. 返回是否可以正常挂载
 */
export async function startStandalone(): Promise<boolean> {
  const params = parseStandaloneParams();

  if (!validateStandaloneParams(params)) {
    console.warn('[standalone] URL 缺少必要参数 (workspaceId/wsProjectId/token)');
    return false;
  }

  const loginResult = await standaloneLogin(params);
  if (!loginResult) {
    return false;
  }

  await initStandaloneAuth(params, { baseInfo: { username: loginResult.userName } });

  return true;
}
