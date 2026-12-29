<template>
  <div id="gtmMobileLayout" :class="[$style.layout, isChatPage && $style.chatLayout, isEvidencePage && $style.plainLayout]" :style="layoutStyle">
    <!-- 顶栏（Figma 移动端/菜单栏：菜单 | 标题 | 新对话 或 导出+刷新） -->
    <gtm-nav-bar
      v-if="!isEvidencePage"
      :title="title"
      :subtitle="subtitle"
      :mode="navMode"
      :can-export="canExport"
      :refreshing="refreshing"
      @menu="drawerVisible = true"
      @new-chat="handleNewChat"
      @refresh="handleRefresh"
      @export="handleExport"
    />

    <!-- 内容区 -->
    <main :class="$style.main">
      <!-- 无任何功能页面权限（仅按菜单按钮权限判断） -->
      <van-empty v-if="isDenied" image="error" :description="GTM_TIPS.noPagePermission" />
      <router-view v-else-if="isReady" v-slot="{ Component }">
        <keep-alive :include="KEEP_ALIVE_PAGES">
          <component :is="Component" />
        </keep-alive>
      </router-view>
      <div v-else :class="$style.loading">
        <van-loading :color="C.primary5" vertical> 加载中... </van-loading>
      </div>
    </main>

    <!-- 左侧抽屉：导航 + 历史对话 + 用户信息 -->
    <van-popup v-model:show="drawerVisible" position="left" :class="$style.drawer">
      <gtm-sider @navigate="drawerVisible = false" />
    </van-popup>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 移动端主布局：顶栏 + 内容区 + 左侧抽屉；visual viewport 跟随键盘，进入时识别账号品类
 */
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast } from 'vant';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { GTM_AGENT_NAME, GTM_ROUTES, GTM_TIPS, PAGE_UPDATE_NOTES } from '@chatbi/shared/constants/gtm';
import type { GtmNotePage } from '@chatbi/shared/constants/gtm';
import { useGtmPageGuard } from '@chatbi/shared/composables/gtm/use-gtm-page-guard';
import GtmNavBar from '@/components/gtm/gtm-nav-bar.vue';
import { useGtmNavTitle } from '../../composables/use-gtm-nav-title';
import { useCurrentPageActions } from '../../composables/use-gtm-page-actions';
import { useVisualViewport } from '../../composables/useVisualViewport';
import GtmSider from './gtm-sider.vue';

// 需要缓存的列表页（返回时保留筛选、页码与滚动位置）
const KEEP_ALIVE_PAGES = ['GtmDailyWork', 'GtmPriceInspection', 'GtmCompetitorMonitor', 'GtmKeyModel', 'GtmLaunch'];

const route = useRoute();
const router = useRouter();
const gtmStore = useGtmStore();
const { height, offsetTop } = useVisualViewport();

// 抽屉显隐
const drawerVisible = ref(false);
// 无权限页面跳转第一个有权限的页面；全部无权限时 isDenied 为 true
const { isDenied } = useGtmPageGuard();

// 按钮权限已加载完成
const isReady = computed(() => gtmStore.permissionLoaded);

// 是否对话页（新对话 / 会话详情：白底，无顶部渐变）
const isChatPage = computed(() => route.name === GTM_ROUTES.chat);
// 是否证据链页（无顶栏、无渐变背景）
// 证据链页 / 竞品百科页：无顶栏的详情页布局
const isEvidencePage = computed(() => route.name === GTM_ROUTES.evidence || route.name === GTM_ROUTES.launchDetail);
// 标题：对话页显示会话标题（新对话为“新对话”），其他页显示页面名称
const title = computed(() =>
  isChatPage.value ? chatTitle.value || '新对话' : String(route.meta?.title || GTM_AGENT_NAME),
);
// 副标题：三个功能页在标题正下方展示数据更新时间
const NOTE_PAGE_BY_ROUTE: Record<string, GtmNotePage> = {
  [GTM_ROUTES.daily]: 'daily',
  [GTM_ROUTES.inspection]: 'inspection',
  [GTM_ROUTES.competitor]: 'competitor',
};
const subtitle = computed(() => {
  const page = NOTE_PAGE_BY_ROUTE[String(route.name)];
  return page ? PAGE_UPDATE_NOTES[page] : '';
});
// 当前会话标题（对话页同步）
const { chatTitle } = useGtmNavTitle();
// 当前功能页注册的顶栏操作
const pageActions = useCurrentPageActions();
// 刷新中
const refreshing = ref(false);
// 右侧操作：对话页新对话；注册了刷新的功能页展示导出 + 刷新
const navMode = computed(() => {
  if (route.name === GTM_ROUTES.chat) {
    return 'chat';
  }
  return pageActions.value?.refresh ? 'tools' : 'none';
});
// 是否展示导出（页面提供导出能力时）
const canExport = computed(() => !!pageActions.value?.export);
// 根容器跟随 visual viewport（iOS 键盘弹起时不整体上移）
const layoutStyle = computed(() => ({
  height: `${height.value}px`,
  transform: `translateY(${offsetTop.value}px)`,
}));

onMounted(() => {
  gtmStore.loadPermissions();
});

/**
 * 刷新当前功能页（防重复点击）
 * @returns {Promise<void>} 完成
 */
async function handleRefresh(): Promise<void> {
  if (refreshing.value) {
    return;
  }
  refreshing.value = true;
  try {
    await pageActions.value?.refresh?.();
  } finally {
    refreshing.value = false;
  }
}

/**
 * 导出当前功能页
 * @returns {Promise<void>} 完成
 */
async function handleExport(): Promise<void> {
  await pageActions.value?.export?.();
}

/**
 * 新对话：已在空白新对话时提示
 */
function handleNewChat(): void {
  if (route.name === GTM_ROUTES.chat && !route.params.id) {
    showToast('当前已是新对话');
    return;
  }
  router.push({ name: GTM_ROUTES.chat, query: { t: String(Date.now()) } });
}
</script>

<style module lang="less">
.layout {
  position: fixed;
  top: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow: hidden;
  // 顶部浅主色渐变（Figma Rectangle 2：#ECF8F8 → #F7F8FA，高 150）
  background: @gtm-fill-1 linear-gradient(180deg, @gtm-primary-1 0%, @gtm-fill-1 150px) no-repeat;
}

// 对话页（Figma 移动端-新对话）：纯白底
.chatLayout {
  background: @gtm-white;
}

// 证据链页：纯色底，无顶部渐变
.plainLayout {
  background: @gtm-fill-1;
}
.main {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}

.drawer {
  width: 280px;
  height: 100%;
}
</style>
