import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper';

/** ant-design-vue 组件前缀，与 variable.less @ant-prefix 和 vite.config.ts modifyVars 保持一致 */
export const ANT_PREFIX = 'chatBIWebAnt';

export const SMALL_NODE_HEIGHT = 65;
export const LARGE_NODE_HEIGHT = 235;
/** 导出报告 HTML/PDF 的最大宽度（px），与 common.less 的 @scroll-width 保持一致 */
export const REPORT_EXPORT_WIDTH = 890;

export const isLangGraphMode = !!qiankunWindow.chatBIConfigs?.isLangGraphMode || false;
export const isJuData = qiankunWindow.chatBIConfigs?.source === 'JudData';
export const MENUS = {
  newChat: 'newChat',
  chat: 'Chat',
  myReports: 'myReports',
  reportDetail: 'ReportDetail',
  myReportForms: 'myReportForms',
  skills: 'skills',
  skillDetail: 'skillDetail',
  myMonitors: 'myMonitors',
  monitorPush: 'monitorPush',
  mobileMonitorPush: 'monitorPushMobile',
  dashboard: 'dashboard',
};

// 入口 source 判定
export const isQiankun = !!qiankunWindow.__POWERED_BY_QIANKUN__;

/**
 * 解析当前入口 source（同步，模块加载时一次计算后稳定）
 *
 * 非 qiankun 模式下的判定：
 *   1. URL `source` 参数（feishuApp/financialAI/digitalizedStore 等显式入口）
 *   2. 其他（无 source 且非 qiankun） → 默认 SSO 入口 → 'sso'
 *
 * 约定：所有 token 免密入口（含 financialAI）URL 都带 source 参数，故无 source 的非 qiankun
 * 入口仅 SSO 一种，统一 fallback 'sso'。
 *
 * 注意：与 chatBIConfigs.source（部署侧静态标识，如 'JudData'）是不同维度，不要混淆。
 */
function resolveCurrentSource(): string {
  if (isQiankun) return 'qiankun';
  const search = new URLSearchParams(window.location.search);
  const urlSource = search.get('source');
  if (urlSource) return urlSource;
  return 'sso';
}

export const currentSource = resolveCurrentSource();
/** 是否为飞书浏览器入口（在飞书中用浏览器打开访问，URL source=feishu） */
export const isFeishuBrowser = currentSource === 'feishu';
/** 是否为飞书 App H5 入口（飞书工作台打开，URL source=feishuApp）。同步可读，登录完成前即可判定 */
export const isFeishuApp = currentSource === 'feishuApp';
/** 是否为 SSO 入口（默认独立部署入口 / loginCheck 回调）。同步可读，登录链路完成前即可判定 */
export const isSso = currentSource === 'sso';
/** 是否为金融AI入口 */
export const isFinancialAI = currentSource === 'financialAI';
export const fimaSystem = 'fima';

export const isInIframe = window.self !== window.top;
console.log('isInIframe', isInIframe);
