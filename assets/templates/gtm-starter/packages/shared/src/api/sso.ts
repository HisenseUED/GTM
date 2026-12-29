import axios from '@chatbi/shared/lib/api.request';

/** /user/userInfo 接口返回数据 */
export interface UserInfoData {
  /** 用户名（写入 baseInfo.username） */
  userName: string;
  /** 是否为 OA/LDAP 账号（参考 dataspherestudio，用于登出策略判定） */
  isLdap?: boolean;
}

/**
 * 验证登录态并拉取用户基本信息
 *
 * 用于 SSO /loginCheck 中转页验证 cookie 已生效。
 * 业务 cookie 由后端 Set-Cookie HttpOnly，浏览器同源自动携带，无需前端注入。
 */
export const getUserInfo: any = () => {
  return axios.request({
    url: '/user/userInfo',
    method: 'GET',
  });
};

/**
 * 后端登出
 *
 * 调用 /auth/sso/logout 清除后端 session + HttpOnly cookie。
 * 该接口由 nginx 直接代理到 SSO 后端，不走 /api/rest_j/v1 前缀。
 * 前端负责清自身 localStorage/cookie 后跳 SSO logout。
 * 接口失败不应阻塞前端登出流程（最大努力清后端 session）。
 */
export const backendLogout = (): Promise<unknown> => {
  return fetch(`${window.location.origin}/auth/sso/logout`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
  });
};
