import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper';
import { useQiankunStore } from '../store/modules/qiankun/index';
import { queryUserMenus } from '../api/standalone';

interface AuthKeys {
  OP_CONFIG: string;
  [key: string]: string;
}

/** 菜单枚举值 */
export const AUTH_KEY_ENUMS: AuthKeys = qiankunWindow.routes?.authKeys || {
  QUERY_PAGE: 'QUERY_PAGE',
  SYSTEM_SETTING: 'SYSTEM_SETTING',
  SKILL: 'SKILL',
  CREATE: 'CREATE',
  DELETE: 'DELETE',
  EDIT: 'EDIT',
  ONLINE: 'ONLINE',
  OFFLINE: 'OFFLINE',
};

export const getAgentAuthMap = (): Record<string, boolean> => {
  let authData: { menus?: string[]; functions?: string[] } | undefined;
  try {
    const store = useQiankunStore();
    authData = store.state.userAgentAuthList;
  } catch {
    authData = qiankunWindow.qiankunProps?.userAgentAuthList;
  }
  const menus: string[] = authData?.menus || [];
  const functions: string[] = authData?.functions || [];
  const map: Record<string, boolean> = {};
  [...menus, ...functions].forEach((key) => {
    map[key] = true;
  });
  return map;
};

export const checkAuth = (authKey: string): boolean => {
  const authMap = getAgentAuthMap();
  return !authKey || authMap[authKey] === true;
};

export async function initAgentAuth(): Promise<void> {
  try {
    const res: any = await queryUserMenus();
    if (res.status === 0) {
      const result = res.data?.result || res.data || {};
      const userAgentAuthList = { menus: result.menus || [], functions: result.functions || [] };

      const { loadStandaloneStore } = useQiankunStore();
      loadStandaloneStore({ userAgentAuthList });

      qiankunWindow.qiankunProps = {
        ...qiankunWindow.qiankunProps,
        userAgentAuthList,
      };

      console.log('[auth] 菜单功能项权限加载完成');
    } else {
      console.error('[auth] 获取菜单功能项权限失败:', res.message);
    }
  } catch (error) {
    console.error('[auth] 获取菜单功能项权限请求异常:', error);
  }
}
