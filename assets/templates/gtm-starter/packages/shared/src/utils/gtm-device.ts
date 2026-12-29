/*
 * @Description: GTM 统一入口设备分流：Web(/gtm/) 与 Mobile(/gtm/m/) 共用一个入口地址，按设备跳转
 *   - 生产同域：sessionStorage 中的 msc 登录态天然共享，仅改写路径，保留 search 与 hash 路由
 *   - 本地开发跨端口：sessionStorage 不共享，跳转时通过 URL 参数 pangeaToken 携带登录态
 */
import { MSC_STORAGE_KEYS, getMscToken } from './gtm-auth';

// 强制端参数：?gtmEnd=pc / ?gtmEnd=mobile（调试或用户主动切换时使用，写入会话后不再自动分流）
const FORCE_END_PARAM = 'gtmEnd';
const FORCE_END_STORAGE_KEY = 'gtm-force-end';

// PC 部署路径（与 vite base 一致）
export const GTM_WEB_PATH = import.meta.env.VITE_GTM_PUBLIC_PATH || '/gtm/';
// 移动端部署路径（嵌套在 PC 路径下，Nginx 只需配置一个 location）
export const GTM_MOBILE_PATH = import.meta.env.VITE_GTM_MOBILE_PATH || `${GTM_WEB_PATH}m/`;

/** 目标端 */
export type GtmEnd = 'pc' | 'mobile';

/**
 * 是否移动设备（手机 / 移动端 App 内 WebView；平板按 PC 处理，PRD 要求 PC 优先）
 * @returns {boolean} 是否移动设备
 */
export function isMobileDevice(): boolean {
  const ua = navigator.userAgent || '';
  const isPhone = /Android.*Mobile|iPhone|iPod|Windows Phone|HarmonyOS.*Mobile|Mobile.*(Lark|Feishu)/i.test(ua);
  const isSmallScreen = Math.min(window.screen.width, window.screen.height) < 768;
  return isPhone || (/Android|Mobile/i.test(ua) && isSmallScreen);
}

/**
 * 读取强制端（URL 参数优先，并写入会话）
 * @returns {GtmEnd | ''} 强制端
 */
function getForcedEnd(): GtmEnd | '' {
  const value = new URLSearchParams(window.location.search).get(FORCE_END_PARAM);
  if (value === 'pc' || value === 'mobile') {
    sessionStorage.setItem(FORCE_END_STORAGE_KEY, value);
    return value;
  }
  const stored = sessionStorage.getItem(FORCE_END_STORAGE_KEY);
  return stored === 'pc' || stored === 'mobile' ? stored : '';
}

/**
 * 计算目标端地址（保留 search 与 hash 路由）
 * @param {GtmEnd} end 目标端
 * @returns {string} 目标地址
 */
function buildTargetUrl(end: GtmEnd): string {
  // 本地开发两端端口不同，使用独立配置的开发地址
  const devBase = end === 'mobile' ? import.meta.env.VITE_GTM_MOBILE_DEV_URL : import.meta.env.VITE_GTM_WEB_DEV_URL;
  const base = import.meta.env.DEV && devBase ? devBase : `${window.location.origin}${end === 'mobile' ? GTM_MOBILE_PATH : GTM_WEB_PATH}`;
  const target = new URL(base, window.location.origin);
  new URLSearchParams(window.location.search).forEach((value, key) => target.searchParams.set(key, value));
  // 跨源（本地开发）时携带登录态
  const token = getMscToken();
  if (target.origin !== window.location.origin && token && !target.searchParams.has(MSC_STORAGE_KEYS.cookieToken)) {
    target.searchParams.set(MSC_STORAGE_KEYS.cookieToken, token);
  }
  target.hash = window.location.hash;
  return target.toString();
}

/**
 * 按设备分流：当前端与设备不匹配时跳转到目标端
 * @param {GtmEnd} current 当前应用所属端
 * @returns {boolean} 是否已发起跳转（调用方应停止后续启动流程）
 */
export function redirectByDevice(current: GtmEnd): boolean {
  // 设计演示模式：不做设备分流
  if (import.meta.env.VITE_GTM_DEMO === 'true') {
    return false;
  }
  const forced = getForcedEnd();
  const expected: GtmEnd = forced || (isMobileDevice() ? 'mobile' : 'pc');
  if (expected === current) {
    return false;
  }
  // 移动端在 PC 上打开时，仅生产环境回跳 PC（本地开发需在 PC 浏览器调试移动端页面）
  if (current === 'mobile' && import.meta.env.DEV && !forced) {
    return false;
  }
  window.location.replace(buildTargetUrl(expected));
  return true;
}
