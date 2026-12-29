import axios, { type AxiosRequestConfig } from 'axios';
import getCommonHeaders from '@chatbi/shared/composables/useHeaders';
import { clearStandaloneStorage, redirectTo403 } from '@chatbi/shared/composables/useStandalone';
import { isFeishuApp, isQiankun, isSso } from '@chatbi/shared/constants/config';
import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper';
import { t } from '@chatbi/shared/locales';

export type ErrorMessageFn = (msg: string) => void;

let _errorMessage: ErrorMessageFn = (msg) => {
  console.error('[HttpRequest]', msg);
};

export function setupHttpRequestErrorMessage(fn: ErrorMessageFn) {
  _errorMessage = fn;
}

const baseURL = import.meta.env.VITE_AI_APP_API_URL;

/**
 * 401 防抖标志位：避免并发请求同时 401 触发多次跳转
 *
 * 第一个 401 触发后置 true，跳转完成前后续 401 直接 reject 不重复处理。
 */
let isRedirecting = false;

/** 网络不稳定提示防抖：3 秒内只弹一次 */
let lastNetworkWarningTime = 0;

/**
 * 处理 401 未授权：清登录态 + 按入口分流跳转
 *
 * 分流策略（入口判定统一用 config 同步常量 isFeishuApp/isQiankun/isSso）：
 *   - 飞书入口（isFeishuApp）：跳 403 让页面稳定，用户从飞书工作台重进
 *   - qiankun 模式（isQiankun）：调主应用 goLogin 回调，缺失时 fallback 403
 *   - standalone 模式（URL 含 token）：跳 403 提示重新获取链接
 *   - SSO 模式（isSso）：重新走 SSO 登录（startSsoApp），配置缺失/防循环命中时跳 403
 *
 * 动态 import 调用 useSsoAuth，避免与 api/sso 形成循环依赖。
 */
export async function handleUnauthorized(): Promise<void> {
  if (isRedirecting) return;

  // dev 模式：mock 数据不依赖真实登录态，401 只 warn 不做任何清理/跳转
  // 避免破坏 dev mock 加载的 store，也避免 reload 形成无限刷新循环
  const isDev = import.meta.env.DEV ?? process.env.NODE_ENV === 'development';
  if (isDev) {
    console.warn('[axios] 401 in dev mode — ignored (mock mode)');
    return;
  }

  // loginCheck 阶段（SSO 回调验证）401：不触发 SSO 跳转
  // ssoLogout 跳 logoutUrl → nginx /logout → authorize → 后端 callback → loginCheck → getUserInfo 401 → 死循环
  // 让 getUserInfo reject、LoginCheck 组件 catch 显示失败态，便于 vconsole 排查
  if (typeof window !== 'undefined' && window.location.hash.includes('loginCheck')) {
    console.warn('[axios] 401 in loginCheck — let LoginCheck handle (avoid SSO loop)');
    return;
  }

  isRedirecting = true;

  // 1. 清 localStorage 残留的独立模式 token（HttpOnly cookie 由后端清，前端无法操作）
  clearStandaloneStorage();

  // 2. 重置 store（HttpOnly cookie 由后端清，前端无法操作）
  try {
    const { useUserStore } = await import('@chatbi/shared/store/modules/user/index');
    const { useQiankunStore } = await import('@chatbi/shared/store/modules/qiankun/index');
    useUserStore().resetUserInfo();
    const { loadStandaloneStore } = useQiankunStore();
    loadStandaloneStore({
      standaloneReady: false,
      baseInfo: {},
      userAgentAuthList: { menus: [], functions: [] },
      workspaceId: '',
      wsProjectId: 0,
    });
  } catch (err) {
    console.error('[axios] reset store failed', err);
  }

  // 3. 按入口分流
  try {
    if (isFeishuApp) {
      // 飞书模式：reload 会触发 startFeishuApp 重走免登，但持续 401 时 reload 循环
      // 跳 403 让页面稳定（便于 vconsole 排查），用户从飞书工作台重进
      redirectTo403({ reason: 'feishu' });
      return;
    }

    if (isQiankun) {
      const goLogin = (qiankunWindow as any).qiankunProps?.goLogin;
      if (typeof goLogin === 'function') {
        goLogin();
        return;
      }
      redirectTo403({ reason: 'default' });
      return;
    }

    const hasUrlToken = !!new URLSearchParams(window.location.search).get('token');
    if (hasUrlToken) {
      // standalone 模式：reload 会循环（URL token 失效时），跳 403 提示重新获取链接
      redirectTo403({ reason: 'token' });
      return;
    }

    // 默认分支（非飞书/非 qiankun/无 token）
    // SSO 场景判定用同步常量 currentSource（模块加载时即可判定，不依赖登录链路完成）
    if (isSso) {
      // SSO 场景 cookie 失效 → 先清 SSO session 再跳登录，强制用户手动输密码
      // 动态 import 避免与 useSsoAuth 形成循环依赖（useSsoAuth → api/sso → axios）
      const { ssoLogout } = await import('@chatbi/shared/composables/useSsoAuth');
      await ssoLogout();
    } else {
      // 非 SSO 链路（异常/未知入口）：跳 403 而非 reload，避免 reload 被后端 302 到内部端口
      redirectTo403({ reason: 'default' });
    }
  } catch (err) {
    console.error('[axios] handleUnauthorized fallback', err);
    redirectTo403({ reason: 'default' });
  }
}

/** 带 HTTP status 的 Error，供下游（如 LoginCheck 探活）区分 401 与 500/网络错误 */
interface ErrorWithStatus extends Error {
  status?: number;
}

/** 构造 401 未授权 Error（挂 status 供下游区分错误类型），避免 interceptor 两处重复创建 */
function createUnauthorizedError(): ErrorWithStatus {
  const err = new Error('未授权，已触发重新登录') as ErrorWithStatus;
  err.status = 401;
  return err;
}

class HttpRequest {
  getInsideConfig() {
    const config = {
      baseURL,
      timeout: 60 * 3 * 1000,
      headers: getCommonHeaders(),
      withCredentials: false,
    };
    return config;
  }

  interceptors(instance: any) {
    instance.interceptors.request.use(
      (config: any) => {
        if (!checkNetworkStatus()) {
          const now = Date.now();
          if (now - lastNetworkWarningTime > 3000) {
            lastNetworkWarningTime = now;
            _errorMessage(t('systemAlert.networkUnstable'));
          }
          return Promise.reject(new Error('network_unstable'));
        }
        return config;
      },
      (error: any) => Promise.reject(error),
    );

    instance.interceptors.response.use(
      (res: { data: any; status: any }) => {
        const { data } = res;
        // 登录失效判定：judata 后端约定 status === -1（HTTP 200 + 业务码 -1），不通过 HTTP 401 / data.code 判定
        if (data.status === -1) {
          handleUnauthorized();
          return Promise.reject(createUnauthorizedError());
        }
        // 业务失败：兼容两种响应格式
        //   新格式：status === 1（0=成功，1=失败，-1=登录失效）+ message
        //   旧格式：code !== 200 + msg
        if (data.status === 1 && data.message) {
          _errorMessage(data.message);
        } else if (data.code !== 200 && data.msg) {
          _errorMessage(data.msg);
        }
        return data;
      },
      (error: any) => {
        // 登录失效判定 1：响应体业务码 status === -1（judata 后端约定）
        if (error?.response?.data?.status === -1) {
          handleUnauthorized();
          return Promise.reject(createUnauthorizedError());
        }
        // 登录失效判定 2：HTTP 401 状态码（cookie 过期/被删除，后端直接返回 401）
        if (error?.response?.status === 401) {
          handleUnauthorized();
          return Promise.reject(createUnauthorizedError());
        }
        if (error.code === 'ECONNABORTED' && error.message.indexOf('timeout') !== -1) {
          _errorMessage('请求超时，请稍后再试');
        } else if (error.response?.data?.message) {
          _errorMessage(error.response.data.message);
        } else if (error.message && !error.message.toLowerCase().includes('cancel') && error.message !== 'network_unstable') {
          _errorMessage(error.message);
        }
        return Promise.reject(error);
      },
    );
  }

  request(options: AxiosRequestConfig<any>) {
    const instance = axios.create();
    const config = { ...this.getInsideConfig(), ...options };

    config.headers = (config.headers || {}) as any;
    Object.assign(config.headers, this.getInsideConfig().headers, options.headers);

    if (config.data instanceof FormData) {
      delete (config.headers as any)['Content-Type'];
    }

    this.interceptors(instance);
    return instance(config);
  }

  getFile(options: AxiosRequestConfig<any>) {
    const instance = axios.create();
    options = Object.assign(this.getInsideConfig(), options);
    this.interceptors(instance);
    options.responseType = 'blob';
    return instance(options);
  }
}

const checkNetworkStatus = () => navigator.onLine;

export default HttpRequest;
