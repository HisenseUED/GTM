/*
 * @Author: GTM
 * @Date: 2026-11-03 10:01:39
 * @LastEditors: GTM
 * @LastEditTime: 2026-11-30 15:24:36
 * @FilePath: \gtm-competition-helper-web\packages\web\src\main.ts
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
/*
 * @Description: GTM 竞价策略助手 PC 端入口
 *   - 统一入口：移动设备访问 PC 地址时回跳移动端
 *   - 登录鉴权复用 msc-front 登录态（与移动端、detailgen 一致）
 */
import { createApp } from 'vue';
import smoothscroll from 'smoothscroll-polyfill';
import App from './App.vue';
import { setupI18n } from '@chatbi/shared/locales';
import { setupAssets } from '@chatbi/shared/plugins';
import { setupStore } from '@chatbi/shared/store';
import { router, addRouterHooks } from './router';
import SvgImg from '@chatbi/shared/components/SvgImg/index.vue';
import NoData from '@chatbi/shared/components/NoData/index.vue';
import 'virtual:svg-icons-register';
import { setRedirectTo403Callback, type RedirectOptions } from '@chatbi/shared/composables/useStandalone';
import { startMscAuth } from '@chatbi/shared/composables/gtm/start-msc-auth';
import { redirectByDevice } from '@chatbi/shared/utils/gtm-device';
import { ANT_PREFIX } from '@chatbi/shared/constants/config';
import { installEllipsisTip } from '@/hooks/use-ellipsis-tip';
import { initTracking } from '@chatbi/shared/utils/tracking';

// 引入企业版组件库 + 样式
import JhkAntd, { ConfigProvider as AConfigProvider } from '@jhkfe/ant-design-vue';
import OpUI from '@jhkfe/op-ui';
import '@jhkfe/ant-design-vue/dist/antd.less'; // 引入官方提供的 less 样式入口文件
import '@jhkfe/op-ui/lib/style.less';
import 'vant/lib/index.css';
import './styles/global.less'; // Vant 主题色覆盖 + 全局样式

// 引入 vxe-table 表格组件
import VxeUI from 'vxe-pc-ui';
import VxeUITable from 'vxe-table';
import 'vxe-pc-ui/lib/style.css';
import 'vxe-table/lib/style.css';
import { vxeTableGlobalConfig } from './config/vxe-table';

// GTM 应用名（403 页路由参数）
const GTM_APP_NAME = 'gtm';

// 全局设置 ant-design-vue 主题色（CSS 变量模式）
AConfigProvider.config({
  prefixCls: ANT_PREFIX,
  theme: {
    primaryColor: '#00AAA6',
  },
});

smoothscroll.polyfill();

// 注册 403 跳转回调：支持 reason/errorMsg 参数透传到 403 页 query
setRedirectTo403Callback((options?: RedirectOptions) => {
  const query: Record<string, string> = {};
  if (options?.reason) query.reason = options.reason;
  if (options?.errorMsg) query.errorMsg = options.errorMsg;
  router.push({ name: '403', params: { appName: GTM_APP_NAME }, query });
});

/**
 * 启动应用
 * @returns {Promise<void>} 完成
 */
async function start(): Promise<void> {
  // 统一入口：移动设备访问 PC 地址时跳转移动端（保留 hash 路由），不再挂载 PC 应用
  if (redirectByDevice('pc')) {
    return;
  }
  // 初始化 QuickTracking 埋点（未开启时跳过）
  initTracking();
  addRouterHooks();
  const app = createApp(App);
  setupAssets();
  setupStore(app);
  setupI18n(app);

  app.use(router);
  app.component('SvgImg', SvgImg);
  app.component('NoData', NoData);
  app.use(JhkAntd);
  app.use(OpUI);
  app.use(VxeUI);
  app.use(VxeUITable, vxeTableGlobalConfig);

  // 复用 msc-front 登录态：无 token 回 msc-front 登录页；接口 401 回登录；业务码 302 跳 SSO
  // 无论成功失败都需 mount，否则 RouterView 不会渲染
  await startMscAuth();
  app.mount('#subApp');
  // 全局省略号气泡：所有被「…」省略的文字悬浮显示完整内容
  installEllipsisTip();
}

start();
