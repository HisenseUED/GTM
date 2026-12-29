/*
 * @Description: GTM 竞价策略助手移动端入口
 *   - 统一入口：PC 设备访问移动端地址时回跳 PC（仅生产环境）
 *   - 登录鉴权复用 msc-front 登录态（与 Web 端、detailgen 一致）
 */
import 'amfe-flexible';
import { createApp } from 'vue';
import 'vant/lib/index.css';
import './styles/mobile-global.less';
import MobileApp from './App.vue';
import { setupStore } from '@chatbi/shared/store';
import { setupI18n } from '@chatbi/shared/locales';
import { setupAssets } from '@chatbi/shared/plugins';
import { startMscAuth } from '@chatbi/shared/composables/gtm/start-msc-auth';
import { redirectByDevice } from '@chatbi/shared/utils/gtm-device';
import { initTracking } from '@chatbi/shared/utils/tracking';
import mobileRouter from './router';
import 'virtual:svg-icons-register';
import SvgImg from '@chatbi/shared/components/SvgImg/index.vue';
import NoData from '@chatbi/shared/components/NoData/index.vue';
import vAutoScrollbar from './directives/autoScrollbar';


/**
 * 设计演示模式：桌面浏览器打开时限制为手机宽度居中显示（避免 rem 随屏宽放大）
 * @returns {void}
 */
function limitDemoWidth(): void {
  if (import.meta.env.VITE_GTM_DEMO !== 'true') {
    return;
  }
  const style = document.createElement('style');
  style.textContent = `
    @media (min-width: 541px) {
      html { font-size: 54px !important; background: #e8ebef; }
      body { margin: 0; }
      #mobileApp { position: relative; width: 540px; max-width: 540px; height: 100%; margin: 0 auto; overflow: hidden; background: #fff; box-shadow: 0 0 24px rgba(0,0,0,.12); transform: translateZ(0); }
    }`;
  document.head.appendChild(style);
}
/**
 * 是否启用 vconsole：URL ?vconsole=1 或 chatBIConfigs.enableVConsole
 * @returns {boolean} 是否启用
 */
function shouldEnableVConsole(): boolean {
  const urlFlag = new URLSearchParams(window.location.search).get('vconsole');
  return urlFlag === 'true' || urlFlag === '1';
}

/**
 * 按需初始化 vconsole
 * @returns {Promise<void>} 完成
 */
async function initVConsole(): Promise<void> {
  if (!shouldEnableVConsole()) {
    return;
  }
  const VConsole = (await import('vconsole')).default;
  // eslint-disable-next-line no-new
  new VConsole({ maxLogNumber: 1000 });
}

/**
 * 启动应用
 * @returns {Promise<void>} 完成
 */
async function launch(): Promise<void> {
  // 统一入口：PC 设备打开移动端地址时回跳 PC
  if (redirectByDevice('mobile')) {
    return;
  }
  limitDemoWidth();
  await initVConsole();
  // 初始化 QuickTracking 埋点（未开启时跳过）
  initTracking();
  const app = createApp(MobileApp);
  setupStore(app);
  setupI18n(app);
  setupAssets();
  app.use(mobileRouter);
  app.component('SvgImg', SvgImg);
  app.component('NoData', NoData);
  app.directive('auto-scrollbar', vAutoScrollbar);
  // 无论鉴权结果都挂载：302/401 已由请求层跳转登录，其他异常由页面内提示
  await startMscAuth();
  app.mount('#mobileApp');
}

launch();
