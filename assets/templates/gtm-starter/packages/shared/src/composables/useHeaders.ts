export interface CommonHeaders {
  'Content-Type': string;
  'X-Timestamp': string;
}

/**
 * 构造业务请求通用 headers
 *
 * 项目启用 HttpOnly cookie 鉴权：业务身份由后端 Set-Cookie HttpOnly 写入，
 * 浏览器同源自动携带，前端无需也无法注入身份信息到请求头。
 */
export function getCommonHeaders(): CommonHeaders {
  return {
    'Content-Type': 'application/json',
    'X-Timestamp': Date.now().toString(),
  };
}

export default getCommonHeaders;
