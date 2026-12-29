<template>
  <div :class="$style.layout">
    <!-- 窄屏悬浮导航展开时的透明点击层（无遮罩色），点击空白处收起 -->
    <div v-if="gtmStore.siderNarrow && gtmStore.siderFloatingOpen" :class="$style.mask" @click="gtmStore.closeFloatingSider()" />
    <!-- 侧边栏占位：窄屏下固定为折叠宽度，悬浮展开时不挤压内容区 -->
    <div :class="[$style.siderSlot, gtmStore.siderNarrow && $style.siderSlotNarrow]">
      <gtm-sider />
    </div>
    <main :class="$style.main">
      <!-- 右侧内容区最小宽度 860，窗口继续缩小时 main 出现横向滚动条 -->
      <div :class="$style.content">
        <!-- 无任何功能页面权限（仅按菜单按钮权限判断） -->
        <n-result v-if="isDenied" status="403" title="暂无权限" :description="GTM_TIPS.noPagePermission" />
        <router-view v-else-if="isReady" v-slot="{ Component }">
          <keep-alive :include="KEEP_ALIVE_PAGES">
            <component :is="Component" />
          </keep-alive>
        </router-view>
        <div v-else :class="$style.loading">
          <n-spin />
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 主布局：左侧导航 + 右侧内容区；进入时识别账号所属品类
 */
import { computed, onMounted, onUnmounted } from 'vue';
import { NResult, NSpin } from 'naive-ui';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { useGtmPageGuard } from '@chatbi/shared/composables/gtm/use-gtm-page-guard';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import GtmSider from './gtm-sider.vue';

// 需要缓存的列表页（从详情返回时保留筛选、页码与滚动位置）
const KEEP_ALIVE_PAGES = ['GtmDailyWork', 'GtmPriceInspection', 'GtmCompetitorMonitor'];

const gtmStore = useGtmStore();
// 无权限页面跳转第一个有权限的页面；全部无权限时 isDenied 为 true
const { isDenied } = useGtmPageGuard();
// 页面断点（Figma）：宽度 < 1280 时侧边栏自动折叠，页面最小宽度 860
const SIDER_COLLAPSE_BREAKPOINT = 1280;
const narrowQuery = window.matchMedia(`(max-width: ${SIDER_COLLAPSE_BREAKPOINT - 1}px)`);

// 按钮权限已加载完成
const isReady = computed(() => gtmStore.permissionLoaded);

/**
 * 同步窄屏状态
 * @param {{ matches: boolean }} event 媒体查询结果
 */
function syncNarrow(event: { matches: boolean }): void {
  gtmStore.setSiderNarrow(event.matches);
}

onMounted(async () => {
  syncNarrow(narrowQuery);
  narrowQuery.addEventListener('change', syncNarrow);
  gtmStore.loadPermissions();
});

onUnmounted(() => {
  narrowQuery.removeEventListener('change', syncNarrow);
  gtmStore.setSiderNarrow(false);
});
</script>

<style module lang="less">
.layout {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  background: @gtm-white;
}

.siderSlot {
  position: relative;
  flex-shrink: 0;
  height: 100%;
}

// 窄屏：占位宽度固定为折叠宽度，悬浮展开的侧边栏覆盖在其上
.siderSlotNarrow {
  z-index: 100;
  width: @gtm-sider-collapsed-width;
}

.mask {
  position: absolute;
  inset: 0;
  z-index: 99;
}

.main {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
}

// 右侧内容区最小宽度 800（Figma：内容 752 + 左右内边距各 24）
.content {
  min-width: @gtm-chat-min-width;
  height: 100%;
}

.loading {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 100%;
}
</style>
