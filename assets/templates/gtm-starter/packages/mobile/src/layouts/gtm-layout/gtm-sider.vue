<template>
  <aside :class="$style.sider">
    <!-- 顶部：Logo + 名称 -->
    <div :class="$style.head">
      <img :src="logoUrl" alt="" :class="$style.logo" />
      <span :class="$style.name">{{ GTM_AGENT_NAME }}</span>
      <!-- 收起导航：位于系统名称右侧 -->
      <button type="button" :class="$style.collapse" aria-label="收起导航" @click="emit('navigate')">
        <gtm-icon name="sidebar" :size="16" />
      </button>
    </div>

    <van-button
      type="primary"
      block
      :class="$style.newChat"
      @click="go({ name: GTM_ROUTES.chat, query: { t: String(Date.now()) } })"
    >
      <gtm-icon name="add" :size="14" :class="$style.newChatIcon" />
      新对话
    </van-button>

    <!-- 导航菜单 -->
    <nav :class="$style.menu">
      <button
        v-for="item in menus"
        :key="item.name"
        type="button"
        :class="[$style.menuItem, route.name === item.name && $style.active]"
        @click="go({ name: item.name })"
      >
        <component :is="item.arcoIcon" v-if="item.arcoIcon" :size="16" />
        <gtm-icon v-else :name="item.icon" :src="getMenuIconSrc(item)" :size="16" />
        <span>{{ item.title }}</span>
        <span v-if="item.name === GTM_ROUTES.launch && launchTodayCount" :class="$style.badge">
          {{ launchTodayCount }}
        </span>
      </button>
    </nav>

    <!-- 历史对话 -->
    <div ref="historyRef" :class="$style.history" @scroll="loadMoreIfNeeded">
      <div :class="$style.groupHead">
        <!-- 点击标题展开 / 收起历史对话列表（与 PC 端一致：展开向下箭头 / 收起向右箭头） -->
        <button
          type="button"
          :class="$style.groupToggle"
          :aria-expanded="historyExpanded"
          @click="historyExpanded = !historyExpanded"
        >
          <span>历史对话</span>
          <gtm-icon :name="historyExpanded ? 'chevron-down' : 'chevron-right'" :size="16" />
        </button>
      </div>
      <!-- 历史对话列表（可折叠） -->
      <div v-show="historyExpanded" :class="$style.list">
        <van-loading v-if="gtmStore.recentLoading" size="16" :class="$style.tip" />
        <div v-else-if="gtmStore.recentError" :class="$style.tip" @click="gtmStore.loadRecentSessions()">
          加载失败，点击重试
        </div>
        <div v-for="group in groups" v-else :key="group.label" :class="$style.group">
          <div :class="$style.groupLabel">{{ group.label }}</div>
          <button
            v-for="session in group.list"
            :key="session.id"
            type="button"
            :class="[
              $style.session,
              route.params.id === session.id && $style.active,
              (pressingKey === session.id || sessionSheet?.targetId === session.id) && $style.pressing,
            ]"
            @click="handleSessionClick(session)"
            @touchstart.passive="startPress(session.id, session, $event)"
            @touchmove.passive="movePress"
            @touchend="cancelPress"
            @touchcancel="cancelPress"
            @contextmenu.prevent
          >
            {{ session.title }}
          </button>
        </div>
        <!-- 滚动加载更多：所有对话在同一列表中展示 -->
        <van-loading v-if="gtmStore.recentLoadingMore" size="16" :class="$style.tip" />
        <div v-else-if="gtmStore.recentMoreError" :class="$style.tip" @click="gtmStore.loadMoreRecentSessions()">
          加载失败，点击重试
        </div>
      </div>
    </div>

    <!-- 历史对话长按操作：置顶 / 重命名 / 删除 -->
    <gtm-session-sheet ref="sessionSheet" @navigate="emit('navigate')" />
    <!-- 用户信息：点击头像与姓名区域弹出浮窗（管理中心 / 退出登录） -->
    <van-popover v-model:show="userMenuVisible" placement="top-end" :show-arrow="false" :offset="[0, -21]" teleport="body">
      <div :class="$style.userMenu" role="menu">
        <button type="button" :class="$style.menuAction" role="menuitem" @click="handleAdmin">
          <icon-folder :size="16" />
          <span>文件库</span>
        </button>
        <button
          type="button"
          :class="[$style.menuAction, $style.menuDanger]"
          role="menuitem"
          :disabled="logoutLoading"
          @click="handleLogout"
        >
          <van-loading v-if="logoutLoading" size="16" />
          <icon-poweroff v-else :size="16" />
          <span>退出登录</span>
        </button>
      </div>
      <template #reference>
        <button type="button" :class="$style.footer" aria-haspopup="menu" aria-label="用户菜单">
          <span :class="$style.avatar">{{ (gtmStore.mscUser?.userName || 'G').slice(0, 1) }}</span>
          <span :class="$style.user">
            <span :class="$style.userLine">
              <span>{{ gtmStore.mscUser?.userName || '--' }}</span>
              <span v-if="gtmStore.userCategoryTag" :class="$style.userTag">{{ gtmStore.userCategoryTag }}</span>
            </span>
            <span :class="$style.post">{{ gtmStore.userPosition || '--' }}</span>
          </span>
          <!-- 设置图标（灰色） -->
          <icon-settings :size="18" :class="$style.settings" />
        </button>
      </template>
    </van-popover>
  </aside>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 移动端抽屉导航（Figma 移动端-导航）：新对话、功能菜单、最近对话、用户信息
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import type { Component } from 'vue';
import { showConfirmDialog, showToast } from 'vant';
import { useRoute, useRouter } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { GTM_AGENT_NAME, GTM_ROUTES, SHOW_KEY_MODEL_PAGE, SHOW_LAUNCH_PAGE } from '@chatbi/shared/constants/gtm';
import { getLaunchTodayCountApi } from '@chatbi/shared/api/gtm';
import { IconBarChart, IconFolder, IconNotification, IconPoweroff, IconSettings } from '@arco-design/web-vue/es/icon';
import { getSessionGroupLabel } from '@chatbi/shared/utils/gtm-format';
import type { IChatSession } from '@chatbi/shared/types/gtm';
import GtmIcon from '@/components/gtm/gtm-icon.vue';
import { useLongPress } from '@/composables/use-long-press';
import GtmSessionSheet from './gtm-session-sheet.vue';
import desktopIcon from '../../assets/gtm-desktop.png';
import desktopActiveIcon from '../../assets/gtm-desktop-active.png';
import logoUrl from '../../assets/gtm-logo.png';

// 导航菜单（图标与 PC 端一致：通讯录 / 监控 / 桌面位图）
interface IMenuItem {
  name: string; // 路由名
  title: string; // 标题
  icon?: 'contacts' | 'monitor'; // 矢量图标（跟随文字颜色）
  iconSrc?: string; // 位图图标
  iconActiveSrc?: string; // 位图图标选中态（#1D2129）
  arcoIcon?: Component; // Arco 图标
}

const MENUS: IMenuItem[] = [
  { name: GTM_ROUTES.daily, title: '每日重点工作', icon: 'contacts' },
  ...(SHOW_KEY_MODEL_PAGE ? [{ name: GTM_ROUTES.keyModel, title: '重点产品表现', arcoIcon: IconBarChart }] : []),
  { name: GTM_ROUTES.inspection, title: '我品价格巡检', icon: 'monitor' },
  ...(SHOW_LAUNCH_PAGE ? [{ name: GTM_ROUTES.launch, title: '竞品上新提醒', arcoIcon: IconNotification }] : []),
  { name: GTM_ROUTES.competitor, title: '竞品价格监控', iconSrc: desktopIcon, iconActiveSrc: desktopActiveIcon },
];

const emit = defineEmits<{
  (e: 'navigate'): void;
}>();

const route = useRoute();
const router = useRouter();
const gtmStore = useGtmStore();

// 退出登录请求中（防重复点击）
const logoutLoading = ref(false);
// 用户菜单浮窗
const userMenuVisible = ref(false);
// 历史对话滚动容器
const historyRef = ref<HTMLElement | null>(null);
// 历史对话列表是否展开
const historyExpanded = ref(true);
// 历史对话操作面板
const sessionSheet = ref<InstanceType<typeof GtmSessionSheet> | null>(null);
// 长按历史对话：弹出操作面板
const {
  pressingKey,
  start: startPress,
  move: movePress,
  cancel: cancelPress,
  consumeClick,
} = useLongPress<IChatSession>((session) => sessionSheet.value?.open(session));

// 有权限的导航菜单（盘古平台按钮权限控制）
const menus = computed(() => MENUS.filter((item) => gtmStore.canAccessRoute(item.name)));
// 置顶会话 ID 集合
const pinnedSet = computed(() => new Set(gtmStore.pinnedIds));
// 最近对话分组：置顶会话独立成组并排在最前，其余按 今天 / 7天内 / 30天内 / YYYY-MM 分组
const groups = computed(() => {
  const pinnedList = gtmStore.recentSessions.filter((session) => pinnedSet.value.has(session.id));
  const result: { label: string; list: IChatSession[] }[] = pinnedList.length
    ? [{ label: '置顶', list: pinnedList }]
    : [];
  const unpinnedList = gtmStore.recentSessions.filter((session) => !pinnedSet.value.has(session.id));
  unpinnedList.forEach((session) => {
    const label = getSessionGroupLabel(session.updatedAt);
    const group = result.find((item) => item.label === label);
    if (group) {
      group.list.push(session);
    } else {
      result.push({ label, list: [session] });
    }
  });
  return result;
});

// 列表追加后重新检查是否需要继续加载（首屏内容不足一屏时自动补齐）
watch(
  () => gtmStore.recentSessions.length,
  () => nextTick(loadMoreIfNeeded),
);

// 今日竞品上新数量（菜单角标）
const launchTodayCount = ref(0);
/**
 * 加载今日上新数量
 * @returns {Promise<void>} 完成
 */
async function loadLaunchTodayCount(): Promise<void> {
  if (!SHOW_LAUNCH_PAGE) {
    return;
  }
  try {
    launchTodayCount.value = await getLaunchTodayCountApi();
  } catch (error) {
    launchTodayCount.value = 0;
  }
}
watch(() => route.name, loadLaunchTodayCount);
onMounted(() => {
  loadLaunchTodayCount();
  gtmStore.loadRecentSessions();
});

/**
 * 菜单图标：位图图标选中时使用 #1D2129 版本，矢量图标跟随文字颜色
 * @param {IMenuItem} item 菜单项
 * @returns {string | undefined} 位图地址
 */
function getMenuIconSrc(item: IMenuItem): string | undefined {
  return route.name === item.name && item.iconActiveSrc ? item.iconActiveSrc : item.iconSrc;
}

/**
 * 点击历史对话：长按刚触发过则忽略，否则打开会话
 * @param {IChatSession} session 会话
 */
function handleSessionClick(session: IChatSession): void {
  if (consumeClick()) {
    return;
  }
  go({ name: GTM_ROUTES.chat, params: { id: session.id } });
}
/**
 * 滚动到底部附近（或内容不足一屏）时加载下一页历史对话
 */
function loadMoreIfNeeded(): void {
  const el = historyRef.value;
  if (!el || !historyExpanded.value) {
    return;
  }
  if (!gtmStore.recentHasMore || gtmStore.recentLoadingMore || gtmStore.recentMoreError) {
    return;
  }
  if (el.scrollHeight - el.scrollTop - el.clientHeight < 80) {
    gtmStore.loadMoreRecentSessions();
  }
}

/**
 * 跳转并关闭抽屉
 * @param {RouteLocationRaw} target 目标路由
 */
function go(target: RouteLocationRaw): void {
  router.push(target);
  emit('navigate');
}

/**
 * 进入管理中心（收起浮窗与抽屉）
 */
function handleAdmin(): void {
  userMenuVisible.value = false;
  go({ name: GTM_ROUTES.adminFiles });
}
/**
 * 退出登录：二次确认后走与 PC 端一致的 gtmStore.logout（SSO 退出 / 清除登录态）
 * @returns {Promise<void>} 完成
 */
async function handleLogout(): Promise<void> {
  if (logoutLoading.value) {
    return;
  }
  userMenuVisible.value = false;
  try {
    await showConfirmDialog({ title: '退出登录', message: '确定要退出当前账号吗？' });
  } catch (error) {
    // 用户取消
    return;
  }
  logoutLoading.value = true;
  try {
    await gtmStore.logout();
  } catch (error) {
    showToast('退出登录失败，请稍后重试');
  } finally {
    logoutLoading.value = false;
  }
}
</script>

<style module lang="less">
.sider {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  padding: 12px;
  padding-top: calc(12px + env(safe-area-inset-top));
  background: @gtm-fill-1;
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 44px;
  padding: 0 4px;
}

.logo {
  width: 32px;
  height: 32px;
}

// 系统名称：占满剩余宽度，收起按钮在其右侧
.name {
  flex: 1;
  min-width: 0;
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
  .text-ellipsis();
}

// 收起导航按钮
.collapse {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: @gtm-text-2;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-4;

  &:active {
    background: @gtm-fill-2;
  }
}

// 新对话按钮：高 36 / 圆角 8 / 14px
.newChat {
  --van-button-default-height: 36px;
  --van-button-default-font-size: @gtm-font-14;
  --van-button-radius: 8px;
}

// 新对话 + 图标 14×14
.newChatIcon {
  margin-right: 4px;
  vertical-align: middle;
}

.menu {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding-bottom: 12px;
  border-bottom: 1px solid @gtm-border-2;
}

// 菜单项（Figma conversation-menu-item）：内边距 8 / 间距 8 / 14px 行高 22 / #4E5969
.menuItem {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
  text-align: left;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-8;
}

// 菜单角标：今日上新数量
.badge {
  min-width: 18px;
  padding: 0 5px;
  margin-left: auto;
  font-size: 11px;
  line-height: 18px;
  color: @gtm-white;
  text-align: center;
  background: @gtm-danger;
  border-radius: 9px;
}
// 历史对话项：内边距 4 8 / 14px 行高 22 / #4E5969，单行省略
.session {
  display: block;
  width: 100%;
  padding: 4px 8px;
  -webkit-touch-callout: none;
  user-select: none;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
  text-align: left;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-8;
  .text-ellipsis();
}

// 选中：文字与图标均为 #1D2129（与 PC 端一致）
.active {
  color: @gtm-text-1;
  background: @gtm-white;
  box-shadow: @gtm-shadow-1;
}
// 长按 / 操作面板展开期间的高亮
.pressing {
  background: @gtm-fill-3;
}

// 历史对话区：隐藏滚动条，分组间距 8
.history {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  overflow-y: auto;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

// 历史对话标题（Figma group-title）：12px 600 行高 20 / #86909C
.groupHead {
  padding: 0 8px;
  font-size: @gtm-font-12;
  font-weight: 600;
  line-height: 20px;
  color: @gtm-text-3;
}

// 标题按钮：文字 + 箭头，间距 4（与 PC 端一致）
.groupToggle {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  font-size: inherit;
  font-weight: inherit;
  line-height: inherit;
  color: inherit;
  background: transparent;
  border: none;
}

// 历史对话列表：分组间距 8
.list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

// 分组：标题与条目间距 2
.group {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

// 分组名（今天 / 7天内 ...）：12px 400 行高 20 / #86909C
.groupLabel {
  padding: 0 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-3;
}

.tip {
  padding: 8px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

.footer {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 12px 4px calc(4px + env(safe-area-inset-bottom));
  text-align: left;
  background: transparent;
  border: none;
  border-top: 1px solid @gtm-border-2;
}

.avatar {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 32px;
  height: 32px;
  font-size: @gtm-font-14;
  color: @gtm-white;
  background: @gtm-primary;
  border-radius: 50%;
}

.user {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
}

.userLine {
  display: flex;
  align-items: center;
  gap: 6px;
}

.userTag {
  padding: 0 6px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-purple;
  background: @gtm-purple-bg;
  border-radius: @gtm-radius-4;
}

.post {
  .text-ellipsis();
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

// 设置图标：灰色
.settings {
  flex-shrink: 0;
  color: @gtm-text-3;
}

// 用户菜单浮窗
.userMenu {
  display: flex;
  flex-direction: column;
  min-width: 140px;
  padding: 4px;
}

.menuAction {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 40px;
  padding: 0 12px;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-8;
  &:active {
    background: @gtm-fill-2;
  }
}

.menuDanger {
  color: @gtm-danger;
}
</style>
