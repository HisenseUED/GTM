/*
 * @Description: GTM 接口请求基础封装：复用 msc-front 登录态（Bearer token + msc 网关请求头），mock 开关 + 统一响应类型
 */
import axios from 'axios';
import type { AxiosError, AxiosRequestConfig } from 'axios';
import { buildMscHeaders, redirectToMscLogin, redirectToSso } from '../../utils/gtm-auth';
import type { IGtmResponse } from '../../types/gtm';
import { handleDemoApi } from './demo-api';

/** 网关/后端响应格式：msc 网关 code === '0'、GTM 后端 code === 200 表示成功，302 表示需跳转 SSO */
interface IMscResponse<T> {
  code: string | number;
  data: T;
  msg?: string;
  message?: string;
}

// 成功业务码（msc 网关 '0'，GTM 后端 '200'）
const SUCCESS_CODES = ['0', '200'];

// GTM 后端失败时统一返回的提示（不含具体原因）
const GENERIC_SERVER_MESSAGE = '服务器异常，请联系管理员';

// HTTP 状态码对应的提示
const STATUS_MESSAGES: Record<number, string> = {
  400: '请求参数有误',
  403: '没有操作权限',
  404: '数据不存在或无权访问',
  409: '操作冲突，请刷新后重试',
  503: '服务暂不可用，请稍后重试',
};

/**
 * 获取请求错误的 HTTP 状态码
 * @param {unknown} error 异常
 * @returns {number | null} HTTP 状态码，非 HTTP 错误为 null
 */
export function getHttpStatus(error: unknown): number | null {
  return axios.isAxiosError(error) ? error.response?.status ?? null : null;
}

// 设计演示模式：不登录、不跳转，所有接口在浏览器内返回演示数据（仅用于设计 demo 浏览）
export const IS_GTM_DEMO = import.meta.env.VITE_GTM_DEMO === 'true';
// 是否启用前端 mock：未显式配置 VITE_GTM_USE_MOCK=false 时默认启用；演示模式强制启用
export const USE_GTM_MOCK = IS_GTM_DEMO || import.meta.env.VITE_GTM_USE_MOCK !== 'false';

// 对话接口是否启用 mock：未配置 VITE_GTM_CHAT_MOCK 时跟随 USE_GTM_MOCK；配置为 false 时对话接口单独走真实后端
export const USE_GTM_CHAT_MOCK =
  IS_GTM_DEMO ||
  (import.meta.env.VITE_GTM_CHAT_MOCK === undefined ? USE_GTM_MOCK : import.meta.env.VITE_GTM_CHAT_MOCK !== 'false');

/**
 * 演示模式下的接口响应：命中演示数据则返回，未覆盖的接口返回空成功
 * @param {AxiosRequestConfig} config 请求配置
 * @returns {Promise<IGtmResponse<T>>} 统一响应
 */
function demoResponse<T>(config: AxiosRequestConfig): Promise<IGtmResponse<T>> {
  const path = String(config.url).replace(/^\/gtm\/gtm-backed/, '').split('?')[0];
  let body: Record<string, unknown> = {};
  if (typeof config.data === 'string') {
    try {
      body = JSON.parse(config.data);
    } catch (error) {
      body = {};
    }
  } else if (config.data && typeof config.data === 'object' && !(config.data instanceof FormData)) {
    body = config.data as Record<string, unknown>;
  }
  const data = handleDemoApi(path, body);
  return new Promise((resolve) => {
    setTimeout(() => resolve({ status: 0, message: 'success', data: (data ?? null) as T }), 300);
  });
}

// mock 空数据开关：mock 开启且 VITE_GTM_MOCK_EMPTY=true 时，每日重点工作各模块返回空数据（调试空状态用）
export const USE_GTM_MOCK_EMPTY = USE_GTM_MOCK && import.meta.env.VITE_GTM_MOCK_EMPTY === 'true';

// 接口前缀约定（请求实例不设统一 baseURL，由各接口 url 自行写完整前缀）：
//   - GTM 后端接口：/gtm/gtm-backed + 后端接口地址（如 /gtm/gtm-backed/daily/summary），由 Nginx / dev proxy 去掉前缀后转发至 GTM 后端
//   - msc 网关接口：/gtm/msc + 接口地址（如 /gtm/msc/authority/user/infoPerformance），由 Nginx / dev proxy 去掉前缀后转发至 msc 网关
//   前缀均挂在 /gtm/ 下：线上七层网关只把 msc 域名的 /gtm 转发到 GTM 前端容器，由容器 Nginx 再分发

// mock 默认延迟（毫秒）
const MOCK_DELAY = 400;

// 请求超时（毫秒）
const REQUEST_TIMEOUT = 60 * 1000;

// GTM 专用请求实例
const service = axios.create({ timeout: REQUEST_TIMEOUT });

service.interceptors.request.use((config) => {
  // 每次请求实时读取，保证 msc-front 刷新 token / 切换租户后立即生效
  Object.entries(buildMscHeaders()).forEach(([key, value]) => {
    config.headers.set(key, value);
  });
  return config;
});

service.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    // HTTP 401：登录失效，回 msc-front 登录
    if (error.response?.status === 401) {
      redirectToMscLogin();
    }
    // GTM 后端错误响应（400/404/500 等）带有 message：具体提示优先；
    // 后端对失败统一返回「服务器异常」时，按 HTTP 状态码映射提示
    const body = error.response?.data;
    const status = error.response?.status;
    let backendMessage = '';
    if (typeof body === 'object' && body !== null && 'message' in body) {
      const { message } = body as { message?: unknown };
      backendMessage = typeof message === 'string' ? message : '';
    }
    if (backendMessage && backendMessage !== GENERIC_SERVER_MESSAGE) {
      error.message = backendMessage;
    } else if (status && STATUS_MESSAGES[status]) {
      error.message = STATUS_MESSAGES[status];
    }
    return Promise.reject(error);
  },
);

/**
 * 判断是否为 msc 网关响应
 * @param {unknown} body 响应体
 * @returns {boolean} 是否 msc 格式
 */
function isMscResponse<T>(body: unknown): body is IMscResponse<T> {
  return typeof body === 'object' && body !== null && 'code' in body;
}

/**
 * 归一化响应：msc 格式（code）/ 统一格式（status）均转为 IGtmResponse
 * @param {unknown} body 响应体
 * @returns {IGtmResponse<T>} 统一响应
 */
function normalize<T>(body: unknown): IGtmResponse<T> {
  if (isMscResponse<T>(body)) {
    const code = String(body.code);
    if (code === '302') {
      // 业务码 302：跳转 SSO 登录（对齐 msc-front requestReutrnData）
      redirectToSso(body.data);
    }
    // 302 的 message 固定为 '302'，与 msc-front 一致，便于调用方区分"已跳转登录"
    const message = code === '302' ? '302' : body.msg || body.message || '';
    // msc 网关成功码为 '0'，GTM 后端成功码为 200
    return { status: SUCCESS_CODES.includes(code) ? 0 : 1, message, data: body.data };
  }
  return body as IGtmResponse<T>;
}

/**
 * 发起 GTM 业务请求
 * - JSON：归一化为 IGtmResponse
 * - Blob（导出/下载）：原样返回文件内容
 * @param {AxiosRequestConfig} config 请求配置
 * @returns {Promise<IGtmResponse<T>>} 统一响应
 */
export async function gtmRequest<T>(config: AxiosRequestConfig): Promise<IGtmResponse<T>> {
  // 仅允许请求 /gtm/ 下的相对路径，防止 url 被改写为外部地址（SSRF / 令牌外泄）
  if (typeof config.url !== 'string' || !config.url.startsWith('/gtm/') || config.url.startsWith('//')) {
    throw new Error('非法的请求地址');
  }
  if (IS_GTM_DEMO) {
    return demoResponse<T>(config);
  }
  // 禁止调用方覆盖 baseURL，请求始终走同源相对路径
  const res = await service.request<unknown>({ ...config, baseURL: undefined });
  if (res.data instanceof Blob) {
    return res.data as unknown as IGtmResponse<T>;
  }
  return normalize<T>(res.data);
}

/** 文件下载结果 */
export interface IGtmDownload {
  blob: Blob; // 文件内容
  fileName: string; // 文件名（取自 Content-Disposition，已解码）
}

/**
 * 从 Content-Disposition 解析文件名：优先 filename*=UTF-8''xxx，其次 filename="xxx"；中文为 URL 编码，需解码
 * @param {string | undefined} disposition 响应头
 * @returns {string} 文件名，解析失败返回空字符串
 */
export function parseDispositionFileName(disposition: string | undefined): string {
  if (!disposition) {
    return '';
  }
  const match = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(disposition) || /filename="?([^";]+)"?/i.exec(disposition);
  if (!match) {
    return '';
  }
  const raw = match[1].trim().replace(/^"|"$/g, '');
  try {
    return decodeURIComponent(raw);
  } catch (error) {
    // 非合法 URL 编码时原样返回
    return raw;
  }
}

/**
 * 发起 GTM 文件下载请求（responseType: blob），返回文件内容与 Content-Disposition 中的文件名
 * 后端失败时可能以 JSON 返回错误信息，此时解析后抛错
 * @param {AxiosRequestConfig} config 请求配置
 * @returns {Promise<IGtmDownload>} 下载结果
 */
export async function gtmDownload(config: AxiosRequestConfig): Promise<IGtmDownload> {
  // 与 gtmRequest 一致：仅允许 /gtm/ 下的同源相对路径
  if (typeof config.url !== 'string' || !config.url.startsWith('/gtm/') || config.url.startsWith('//')) {
    throw new Error('非法的请求地址');
  }
  if (IS_GTM_DEMO) {
    const blob = new Blob(['设计演示模式：导出文件为示意内容'], { type: 'text/plain;charset=utf-8' });
    return { blob, fileName: '演示导出.txt' };
  }
  const res = await service.request<Blob>({ ...config, baseURL: undefined, responseType: 'blob' });
  const blob = res.data;
  // 失败时后端返回 JSON（blob 形式）：解析错误信息并抛出
  if (blob.type.includes('application/json')) {
    const body = normalize<unknown>(JSON.parse(await blob.text()));
    throw new Error(body.message || '下载失败');
  }
  const disposition = res.headers['content-disposition'];
  return { blob, fileName: parseDispositionFileName(typeof disposition === 'string' ? disposition : undefined) };
}

/**
 * 构造 mock 成功响应
 * @param {T} data 业务数据
 * @param {number} delay 延迟毫秒
 * @returns {Promise<IGtmResponse<T>>} 统一响应
 */
export function mockSuccess<T>(data: T, delay = MOCK_DELAY): Promise<IGtmResponse<T>> {
  return new Promise((resolve) => {
    setTimeout(() => resolve({ status: 0, message: 'success', data }), delay);
  });
}

/**
 * 构造 mock 失败响应
 * @param {string} message 错误信息
 * @param {number} delay 延迟毫秒
 * @returns {Promise<IGtmResponse<null>>} 统一响应
 */
export function mockFail(message: string, delay = MOCK_DELAY): Promise<IGtmResponse<null>> {
  return new Promise((resolve) => {
    setTimeout(() => resolve({ status: 1, message, data: null }), delay);
  });
}

/**
 * 解包统一响应：status !== 0 时抛错
 * @param {Promise<IGtmResponse<T>>} promise 请求
 * @returns {Promise<T>} 业务数据
 */
export async function unwrap<T>(promise: Promise<IGtmResponse<T>>): Promise<T> {
  const res = await promise;
  if (!res || res.status !== 0) {
    throw new Error(res?.message || '请求失败');
  }
  return res.data;
}
