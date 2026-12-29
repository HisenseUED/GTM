/*
 * @Author: error: git config user.name && git config user.email & please set dead value or install git
 * @Date: 2025-07-17 16:20:57
 * @LastEditors: GTM
 * @LastEditTime: 2025-07-19 18:05:41
 * @FilePath: \jhk_ai_ask_data_front\src\router\index.ts
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: 配置
 */
import type { NavigationGuardWithThis, NavigationHookAfter, Router, RouteRecordRaw } from 'vue-router';
import { createRouter, createWebHashHistory } from 'vue-router';
import { setupPageGuard } from './permission';
import { GTM_AGENT_NAME, GTM_ROUTES } from '@chatbi/shared/constants/gtm';
import { IS_GTM_DEMO } from '@chatbi/shared/api/gtm/request';

// GTM 默认首页：每日重点工作
const GTM_HOME = '/daily-work';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/gtm-layout/index.vue'),
    redirect: GTM_HOME,
    children: [
      {
        // 新建对话 / 历史会话详情
        path: 'chat/:id?',
        name: GTM_ROUTES.chat,
        meta: { title: '新对话' },
        component: () => import('@/views/gtm/chat/index.vue'),
      },
      {
        path: 'daily-work',
        name: GTM_ROUTES.daily,
        meta: { title: '每日重点工作' },
        component: () => import('@/views/gtm/daily-work/index.vue'),
      },
      {
        path: 'key-model',
        name: GTM_ROUTES.keyModel,
        meta: { title: '重点产品表现' },
        component: () => import('@/views/gtm/key-model/index.vue'),
      },
      {
        path: 'launch',
        name: GTM_ROUTES.launch,
        meta: { title: '竞品上新提醒' },
        component: () => import('@/views/gtm/launch/index.vue'),
      },
      {
        path: 'price-inspection',
        name: GTM_ROUTES.inspection,
        meta: { title: '我品价格巡检' },
        component: () => import('@/views/gtm/price-inspection/index.vue'),
      },
      {
        path: 'competitor-monitor',
        name: GTM_ROUTES.competitor,
        meta: { title: '竞品价格监控' },
        component: () => import('@/views/gtm/competitor-monitor/index.vue'),
      },
      {
        path: 'history',
        name: GTM_ROUTES.history,
        meta: { title: '历史对话' },
        component: () => import('@/views/gtm/history/index.vue'),
      },
      {
        path: 'help',
        name: GTM_ROUTES.help,
        meta: { title: '帮助中心' },
        component: () => import('@/views/gtm/help/index.vue'),
      },
    ],
  },
  {
    // 管理中心 · 文件库（独立整页，不带侧栏）
    path: '/admin/files',
    name: 'gtm-admin-files',
    meta: { title: '文件库' },
    component: () => import('@/views/gtm/admin/files.vue'),
  },
  // 组件画廊（仅设计演示模式 build --mode demo 注册；生产构建不含）
  ...(IS_GTM_DEMO
    ? [
        {
          path: '/_gallery',
          name: 'gtm-gallery',
          meta: { title: '组件画廊' },
          component: () => import('@/views/gtm/_gallery/index.vue'),
        },
      ]
    : []),
  {
    // 旧路由兼容：ChatBI 首页/新对话统一重定向到 GTM 首页
    path: '/home',
    redirect: GTM_HOME,
  },
  {
    path: '/conversation',
    redirect: GTM_HOME,
  },
  {
    // SSO 回调中转页（后端 /aibi/sso/callback 302 跳转进入）
    path: '/loginCheck',
    name: 'LoginCheck',
    meta: { publicPage: true },
    component: () => import('@/views/login/LoginCheck.vue'),
  },
  {
    path: '/:appName/403',
    name: '403',
    component: () => import('@/views/exception/403/index.vue'),
  },
  {
    path: '/:pathMatch(.*)*',
    name: '404',
    redirect: GTM_HOME,
  },
];

const base = '';
const router: Router = createRouter({
  history: createWebHashHistory(base),
  routes,
  scrollBehavior: () => ({ left: 0, top: 0 }),
});

setupPageGuard(router);

const beforeEachHook: NavigationGuardWithThis<undefined> = (to, from, next) => {
  console.log('chatBI beforeEach', to, from);
  next();
};
const afterEachHook: NavigationHookAfter = (to, from) => {
  console.log('chatBI afterEach', to, from);
  // 同步页面标题：当前页面名称 + 智能体名称
  const pageTitle = typeof to.meta?.title === 'string' ? to.meta.title : '';
  document.title = pageTitle ? `${pageTitle} - ${GTM_AGENT_NAME}` : GTM_AGENT_NAME;
};

// 已注册钩子的注销函数（qiankun 卸载时移除）
let hookDisposers: Array<() => void> = [];

export const addRouterHooks = () => {
  hookDisposers = [router.beforeEach(beforeEachHook), router.afterEach(afterEachHook)];
};

export const removeRouterHooks = () => {
  // 移除所有路由全局钩子
  hookDisposers.forEach((dispose) => dispose());
  hookDisposers = [];
};

export { router };
