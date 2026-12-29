/*
 * @Description: QuickTracking（QT）Web SDK 初始化与队列调用封装
 *   - 通过 npm 包 @lydaas/quicktracking-js-analytics 动态加载 SDK，不依赖外部 CDN
 *   - 所有调用均 try/catch，埋点失败不影响业务
 */

/** QT SDK 调用队列项 */
interface IQtQueueItem {
  action: string; // 动作名，如 qt.setMetaInfo
  arguments: unknown[]; // 动作参数
}

/** 事件类型：CLK 点击、EXP 曝光、OTHER 其他 */
export type TQtEventType = 'CLK' | 'EXP' | 'OTHER';

/** 事件属性：平铺对象，值为字符串、数字、布尔或字符串数组 */
export type TQtEventProps = Record<string, string | number | boolean | string[]>;

/** 挂在 window 上的 QT 队列 */
type QtWindow = Window & { qt_queue?: IQtQueueItem[] };

// 队列全局变量名
const QT_QUEUE_NAME = 'qt_queue';

// 是否已初始化
let isInited = false;

/**
 * 向 QT 队列推送一个动作，SDK 加载完成后自动消费
 * @param {string} action 动作名
 * @param {unknown[]} args 动作参数
 * @returns {void}
 */
export function pushQtAction(action: string, args: unknown[] = []): void {
  try {
    const win = window as QtWindow;
    win[QT_QUEUE_NAME] = win[QT_QUEUE_NAME] || [];
    win[QT_QUEUE_NAME]?.push({ action, arguments: args });
  } catch (error) {
    console.warn('[tracking] push 失败', error);
  }
}

/**
 * 上报自定义事件（qt.record）
 * 埋点未开启或未初始化时直接忽略
 * @param {string} eventCode 事件编码，需与 QT 控制台事件管理中的编码一致
 * @param {TQtEventProps} params 事件属性（字符串最长 255，数组最多 100 个元素）
 * @param {TQtEventType} eventType 事件类型，默认 CLK（点击）
 * @returns {void}
 */
export function trackEvent(eventCode: string, params: TQtEventProps = {}, eventType: TQtEventType = 'CLK'): void {
  if (!isInited) {
    return;
  }
  pushQtAction('qt.record', [eventCode, eventType, params]);
}

/**
 * 手动上报页面浏览（qt.sendPV）
 * 默认页面自动采集已开启，仅在需要自定义页面编码/标题/属性时调用
 * @param {TQtEventProps} params 页面扩展参数，可含 page_name、page_title、duration（毫秒）
 * @returns {void}
 */
export function trackPageView(params: TQtEventProps = {}): void {
  if (!isInited) {
    return;
  }
  pushQtAction('qt.sendPV', [{ is_auto: false }, params]);
}

/**
 * 设置账号 ID（_user_id），设置后每条事件都会携带；登出时传空字符串重置
 * 须在登录后以及已登录态进入页面时调用
 * @param {string} userId 账号 ID
 * @returns {void}
 */
export function setTrackingUser(userId: string): void {
  if (!isInited) {
    return;
  }
  pushQtAction('qt.setMetaInfo', ['_user_id', userId]);
}

/**
 * 初始化 QT 埋点：注入 SDK 脚本并设置 appKey、收数域名
 * 未开启（VITE_GTM_QT_ENABLE !== 'true'）或缺少配置时直接跳过
 * @returns {void}
 */
export function initTracking(): void {
  if (isInited) {
    return;
  }
  const { VITE_GTM_QT_ENABLE, VITE_GTM_QT_APPKEY, VITE_GTM_QT_DOMAIN, VITE_GTM_QT_DEBUG } = import.meta.env;
  // 未开启或缺少 appKey / 收数域名时不加载 SDK
  if (VITE_GTM_QT_ENABLE !== 'true' || !VITE_GTM_QT_APPKEY || !VITE_GTM_QT_DOMAIN) {
    return;
  }
  try {
    isInited = true;
    // 先写入配置队列，SDK 加载后统一消费
    pushQtAction('qt.setMetaInfo', ['appKey', VITE_GTM_QT_APPKEY]);
    pushQtAction('qt.setMetaInfo', ['DEBUG', VITE_GTM_QT_DEBUG === 'true']);
    pushQtAction('qt.setMetaInfo', ['trackDomain', VITE_GTM_QT_DOMAIN]);
    // 路由为 hash 模式：开启 hashMode，使页面自动采集能识别 hash 路由切换
    pushQtAction('qt.setMetaInfo', ['pageConfig', { hashMode: true }]);
    // 动态加载 npm 包（副作用创建 window.qt / window.qt_queue，并消费上面的配置队列），不阻塞应用启动
    import('@lydaas/quicktracking-js-analytics').catch((error: unknown) => {
      console.warn('[tracking] SDK 加载失败', error);
    });
  } catch (error) {
    console.warn('[tracking] 初始化失败', error);
  }
}
