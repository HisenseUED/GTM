/*
 * @Description: GTM 移动端路由（Hash 模式；路径与 Web 端一致，统一入口分流时 hash 原样透传）
 */
import { createRouter, createWebHashHistory } from 'vue-router';
import type { Router, RouteRecordRaw } from 'vue-router';
import { GTM_AGENT_NAME, GTM_ROUTES } from '@chatbi/shared/constants/gtm';
import { IS_GTM_DEMO } from '@chatbi/shared/api/gtm/request';
import { useShowLoading } from '../hooks/useLoading';

// 默认首页：每日重点工作
const GTM_HOME = '/daily-work';

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('../layouts/gtm-layout/index.vue'),
    redirect: GTM_HOME,
    children: [
      {
        path: 'chat/:id?',
        name: GTM_ROUTES.chat,
        meta: { title: '新对话' },
        component: () => import('../views/gtm/chat/index.vue'),
      },
      {
        path: 'daily-work',
        name: GTM_ROUTES.daily,
        meta: { title: '每日重点工作' },
        component: () => import('../views/gtm/daily-work/index.vue'),
      },
      {
        path: 'key-model',
        name: GTM_ROUTES.keyModel,
        meta: { title: '重点产品表现' },
        component: () => import('../views/gtm/key-model/index.vue'),
      },
      {
        path: 'launch',
        name: GTM_ROUTES.launch,
        meta: { title: '竞品上新提醒' },
        component: () => import('../views/gtm/launch/index.vue'),
      },
      {
        path: 'price-inspection',
        name: GTM_ROUTES.inspection,
        meta: { title: '我品价格巡检' },
        component: () => import('../views/gtm/price-inspection/index.vue'),
      },
      {
        path: 'competitor-monitor',
        name: GTM_ROUTES.competitor,
        meta: { title: '竞品价格监控' },
        component: () => import('../views/gtm/competitor-monitor/index.vue'),
      },
      {
        path: 'evidence',
        name: GTM_ROUTES.evidence,
        meta: { title: '证据链' },
        component: () => import('../views/gtm/evidence/index.vue'),
      },
      {
        path: 'launch-detail',
        name: GTM_ROUTES.launchDetail,
        meta: { title: '竞品百科' },
        component: () => import('../views/gtm/launch-detail/index.vue'),
      },
      {
        path: 'admin/files',
        name: GTM_ROUTES.adminFiles,
        meta: { title: '文件库' },
        component: () => import('../views/gtm/admin/files.vue'),
      },
      {
        path: 'history',
        name: GTM_ROUTES.history,
        meta: { title: '历史对话' },
        component: () => import('../views/gtm/history/index.vue'),
      },
      {
        path: 'help',
        name: GTM_ROUTES.help,
        meta: { title: '帮助中心' },
        component: () => import('../views/gtm/help/index.vue'),
      },
    ],
  },
  // 组件画廊（仅设计演示模式 build --mode demo 注册；生产构建不含入口）
  ...(IS_GTM_DEMO
    ? [
        {
          path: '/_gallery',
          name: 'gtm-gallery',
          meta: { title: '组件画廊' },
          component: () => import('../views/gtm/_gallery/index.vue'),
        },
      ]
    : []),
  {
    path: '/:pathMatch(.*)*',
    redirect: GTM_HOME,
  },
];

const router = createRouter({
  history: createWebHashHistory(),
  routes,
});

/**
 * 路由级 loading 守卫：导航开始挂 loading，结束 300ms 后移除（防快速导航叠加）
 * @param {Router} instance 路由实例
 */
function setupPageGuard(instance: Router): void {
  const removeAllLoading = () => document.querySelectorAll('#route-loading').forEach((el) => el.remove());
  instance.beforeEach((to, from, next) => {
    removeAllLoading();
    const loadingEl = useShowLoading();
    const container = from.name !== undefined ? document.getElementById('gtmMobileLayout') : null;
    (container || document.body).appendChild(loadingEl);
    next();
  });
  instance.afterEach((to) => {
    setTimeout(removeAllLoading, 300);
    // 页面标题：当前页面名称 - 智能体名称
    const pageTitle = typeof to.meta?.title === 'string' ? to.meta.title : '';
    document.title = pageTitle ? `${pageTitle} - ${GTM_AGENT_NAME}` : GTM_AGENT_NAME;
  });
  instance.onError(() => {
    setTimeout(removeAllLoading, 300);
  });
}

setupPageGuard(router);

export default router;
