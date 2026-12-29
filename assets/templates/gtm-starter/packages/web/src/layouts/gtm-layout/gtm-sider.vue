<template>
  <aside
    :class="[$style.sider, collapsed && $style.collapsed, floating && $style.floating]"
    @mouseenter="siderHover = true"
    @mouseleave="siderHover = false"
  >
    <!-- 顶部：Logo + 名称 + 折叠（收起时：移出显示助手图标，移入显示展开图标） -->
    <div :class="$style.head">
      <gtm-logo v-if="!collapsed || !siderHover" />
      <span v-if="!collapsed" :class="$style.name">{{ GTM_AGENT_NAME }}</span>
      <n-tooltip v-if="!collapsed || siderHover" placement="right">
        <template #trigger>
          <button
            type="button"
            :class="$style.iconBtn"
            :aria-label="collapsed ? '展开侧边栏' : '收起侧边栏'"
            @click="gtmStore.toggleSider()"
          >
            <span :class="$style.layoutIcon" aria-hidden="true" />
          </button>
        </template>
        {{ collapsed ? '展开侧边栏' : '收起侧边栏' }}
      </n-tooltip>
    </div>

    <div :class="$style.body">
      <!-- 新对话：收起态为无底色圆形图标按钮（悬停显示圆形背景） -->
      <n-tooltip v-if="collapsed" placement="right">
        <template #trigger>
          <button type="button" :class="$style.collapsedBtn" aria-label="新对话" @click="handleNewChat">
            <!-- Carbon Add 的加号只占 viewBox 的一半，图标盒 24 → 加号实际 12×12 -->
            <n-icon :size="24"><add /></n-icon>
          </button>
        </template>
        新对话
      </n-tooltip>
      <n-button
        v-else
        type="primary"
        block
        :class="$style.newChat"
        :theme-overrides="NEW_CHAT_BTN_THEME"
        :aria-label="'新对话'"
        @click="handleNewChat"
      >
        <template #icon>
          <!-- Carbon Add 的加号只占 viewBox 的一半，图标盒 24 → 加号实际 12×12 -->
          <n-icon :size="24"><add /></n-icon>
        </template>
        <span>新对话</span>
      </n-button>

      <!-- 导航菜单 -->
      <nav :class="$style.menu">
        <template v-for="item in menus" :key="item.name">
          <div v-if="item.dividerBefore" :class="$style.menuDivider" />
          <gtm-sider-item
            :title="item.title"
            :icon="item.icon"
            :icon-src="item.iconSrc"
            :badge="item.name === GTM_ROUTES.launch ? launchTodayCount : undefined"
            :active="route.name === item.name"
            :collapsed="collapsed"
            @click="router.push({ name: item.name })"
          />
        </template>
      </nav>

      <!-- 分隔线：仅展开态显示 -->
      <div v-if="!collapsed" :class="$style.divider" />
      <!-- 历史对话：滚动到底部自动加载下一页 -->
      <div v-if="!collapsed" ref="historyRef" :class="$style.history" @scroll="handleHistoryScroll">
        <div :class="$style.groupHead">
          <!-- 点击标题展开 / 收起历史对话列表 -->
          <button
            type="button"
            :class="$style.groupToggle"
            :aria-expanded="historyExpanded"
            @click="historyExpanded = !historyExpanded"
          >
            <span>历史对话</span>
            <n-icon :size="16"><chevron-down v-if="historyExpanded" /><chevron-right v-else /></n-icon>
          </button>
        </div>
        <gtm-state v-show="historyExpanded" :loading="gtmStore.recentLoading">
          <div v-if="gtmStore.recentError" :class="$style.tip">
            加载失败，
            <button type="button" :class="$style.more" @click="gtmStore.loadRecentSessions()">重试</button>
          </div>
          <div v-else-if="!gtmStore.recentSessions.length && !gtmStore.recentLoading" :class="$style.tip">暂无对话</div>
          <template v-for="group in sessionGroups" :key="group.label">
            <div :class="$style.groupLabel">{{ group.label }}</div>
            <gtm-session-item
              v-for="session in group.list"
              :key="session.id"
              :session="session"
              :active="activeSessionId === session.id"
              :pinned="pinnedSet.has(session.id)"
              @open="openSession(session.id)"
              @pin="sessionActions.togglePin(session, $event)"
              @rename="sessionActions.openRename(session)"
              @delete="sessionActions.confirmDelete(session)"
            />
          </template>
          <!-- 滚动加载状态：加载中 / 加载失败重试 / 没有更多 -->
          <div v-if="gtmStore.recentLoadingMore" :class="$style.tip">加载中...</div>
          <div v-else-if="gtmStore.recentMoreError" :class="$style.tip">
            加载失败，
            <button type="button" :class="$style.more" @click="gtmStore.loadMoreRecentSessions()">重试</button>
          </div>
          <div v-else-if="showNoMore" :class="$style.tip">没有更多了</div>
        </gtm-state>
      </div>
      <!-- 收起态：仅悬停历史对话图标弹出浮窗（不可点击进入历史页；最高 400，内容少时自适应，向下滚动加载更多） -->
      <n-popover
        v-else
        trigger="hover"
        placement="right-start"
        raw
        :show-arrow="false"
        :delay="100"
        :duration="150"
      >
        <template #trigger>
          <div :class="$style.historyTrigger">
            <gtm-sider-item
              title="历史对话"
              :icon-src="historyIcon"
              :active="route.name === GTM_ROUTES.history"
              :collapsed="collapsed"
              :tooltip="false"
            />
          </div>
        </template>
        <div :class="$style.popList" @scroll="handleHistoryScroll">
          <div :class="$style.popTitle">历史对话</div>
          <div v-if="gtmStore.recentError" :class="$style.tip">
            加载失败，
            <button type="button" :class="$style.more" @click="gtmStore.loadRecentSessions()">重试</button>
          </div>
          <div v-else-if="!gtmStore.recentSessions.length" :class="$style.tip">暂无对话</div>
          <!-- 分组列表：分组之间间距 8 -->
          <div :class="$style.popGroups">
            <div v-for="group in sessionGroups" :key="group.label" :class="$style.popGroup">
              <div :class="$style.popGroupLabel">{{ group.label }}</div>
              <button
                v-for="session in group.list"
                :key="session.id"
                type="button"
                :title="session.title"
                :class="[$style.popItem, activeSessionId === session.id && $style.popItemActive]"
                @click="openSession(session.id)"
              >
                {{ session.title }}
              </button>
            </div>
          </div>
          <div v-if="gtmStore.recentLoadingMore" :class="$style.tip">加载中...</div>
          <div v-else-if="gtmStore.recentMoreError" :class="$style.tip">
            加载失败，
            <button type="button" :class="$style.more" @click="gtmStore.loadMoreRecentSessions()">重试</button>
          </div>
          <div v-else-if="showNoMore" :class="$style.tip">没有更多了</div>
        </div>
      </n-popover>
    </div>

    <!-- 重命名对话弹窗 -->
    <gtm-session-rename-modal
      v-model:show="sessionActions.renameVisible.value"
      :title="sessionActions.renameTarget.value?.title || ''"
      :loading="sessionActions.renameLoading.value"
      @submit="sessionActions.submitRename"
    />
    <!-- 底部：用户信息 -->
    <div :class="$style.footer">
      <!-- 点击头像 / 用户信息，在上方弹出退出登录 -->
      <n-popover
        trigger="click"
        placement="top-start"
        raw
        :show-arrow="false"
        :theme-overrides="USER_POPOVER_OVERRIDES"
      >
        <template #trigger>
          <button type="button" :class="$style.userTrigger" aria-label="用户菜单">
            <n-avatar round :size="32" :class="$style.avatar">
              {{ avatarText }}
            </n-avatar>
            <span v-if="!collapsed" :class="$style.user">
              <span :class="$style.userLine">
                <span :class="$style.userName">{{ gtmStore.mscUser?.userName || '--' }}</span>
                <span v-if="gtmStore.userCategoryTag" :class="$style.userTag">{{ gtmStore.userCategoryTag }}</span>
              </span>
              <!-- 职位：不换行，超出省略并悬浮提示完整内容 -->
              <n-tooltip placement="top" :disabled="!gtmStore.userPosition">
                <template #trigger>
                  <span data-no-ellipsis-tip :class="$style.userPost">{{ gtmStore.userPosition || '--' }}</span>
                </template>
                {{ gtmStore.userPosition }}
              </n-tooltip>
            </span>
          </button>
        </template>
        <div :class="$style.userMenu">
          <button type="button" :class="$style.adminEntry" @click="router.push({ name: 'gtm-admin-files' })">
            <icon-settings :size="16" />
            <span>文件库</span>
          </button>
          <button type="button" :class="$style.logout" :disabled="logoutLoading" @click="handleLogout">
            <img :class="$style.logoutIcon" :src="logoutIcon" alt="" />
            <span>退出登录</span>
          </button>
        </div>
      </n-popover>

      <!-- 帮助：位于用户信息右侧，悬停提示"帮助"；收起态隐藏 -->
      <n-tooltip v-if="!collapsed" placement="top">
        <template #trigger>
          <button
            type="button"
            :class="[$style.iconBtn, $style.help]"
            aria-label="帮助"
            @click="router.push({ name: GTM_ROUTES.help })"
          >
            <img :class="$style.helpIcon" :src="helpIcon" alt="" aria-hidden="true" />
          </button>
        </template>
        帮助
      </n-tooltip>
    </div>
  </aside>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 左侧导航：新对话、功能菜单、最近对话、用户信息，可折叠为图标栏
 */
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import type { Component } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { NAvatar, NButton, NIcon, NPopover, NTooltip } from 'naive-ui';
import type { ButtonProps } from 'naive-ui';
import { Add, ChevronDown, ChevronRight } from '@vicons/carbon';
import { ContactsOutlined, MonitorOutlined } from '@ant-design/icons-vue';
import { IconBarChart, IconNotification } from '@arco-design/web-vue/es/icon';
import desktopIcon from '@/assets/gtm/desktop.png';
import helpIcon from '@/assets/gtm/help.png';
import historyIcon from '@/assets/gtm/history.png';
import { IconSettings } from '@arco-design/web-vue/es/icon';
import logoutIcon from '@/assets/gtm/logout.png';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import { GTM_AGENT_NAME, GTM_ROUTES, SHOW_KEY_MODEL_PAGE, SHOW_LAUNCH_PAGE } from '@chatbi/shared/constants/gtm';
import { getSessionGroupLabel } from '@chatbi/shared/utils/gtm-format';
import type { IChatSession } from '@chatbi/shared/types/gtm';
import { getLaunchTodayCountApi } from '@chatbi/shared/api/gtm';
import GtmLogo from '@/components/gtm/gtm-logo.vue';
import { useGtmSessionActions } from '@/hooks/use-gtm-session-actions';
import GtmState from '@/components/gtm/gtm-state.vue';
import GtmSessionItem from './gtm-session-item.vue';
import GtmSessionRenameModal from './gtm-session-rename-modal.vue';
import GtmSiderItem from './gtm-sider-item.vue';

// 导航菜单（V1.0：我品经营 + 竞品监控）
interface IMenuItem {
  name: string;
  title: string;
  icon?: Component;
  iconSrc?: string;
  dividerBefore?: boolean; // 前置分隔线（我品经营 / 竞品监控分组）
  visible?: boolean; // 页面是否开放
}
const MENUS: IMenuItem[] = [
  { name: GTM_ROUTES.daily, title: '每日重点工作', icon: ContactsOutlined },
  { name: GTM_ROUTES.keyModel, title: '重点产品表现', icon: IconBarChart, visible: SHOW_KEY_MODEL_PAGE },
  { name: GTM_ROUTES.inspection, title: '我品价格巡检', icon: MonitorOutlined },
  {
    name: GTM_ROUTES.launch,
    title: '竞品上新提醒',
    icon: IconNotification,
    dividerBefore: true,
    visible: SHOW_LAUNCH_PAGE,
  },
  { name: GTM_ROUTES.competitor, title: '竞品价格监控', iconSrc: desktopIcon },
];

// 用户菜单浮层：去掉 Popover 自带阴影 / 圆角，外观统一由 userMenu 承担，避免圆角外出现多余方块
const USER_POPOVER_OVERRIDES = { boxShadow: 'none', borderRadius: '8px', color: 'transparent' };

// 历史对话距底部多少像素内触发加载下一页
const HISTORY_LOAD_THRESHOLD = 40;

// 新对话按钮：高度 36（Figma）
const NEW_CHAT_BTN_THEME: ButtonProps['themeOverrides'] = { heightMedium: '36px' };

const route = useRoute();
const router = useRouter();
const gtmStore = useGtmStore();

// 历史对话操作：置顶 / 重命名 / 删除
const sessionActions = useGtmSessionActions();
// 有权限的导航菜单（盘古平台按钮权限控制）
const menus = computed(() =>
  MENUS.filter((item) => item.visible !== false && gtmStore.canAccessRoute(item.name)),
);
// 竞品上新提醒角标：当前日期竞品上新数量（0 时不展示）；每次进入页面重新取数
const launchTodayCount = ref(0);
/**
 * 刷新今日上新数量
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
// 鼠标是否在侧边栏内（收起态用于切换助手图标 / 展开图标）
const siderHover = ref(false);
// 历史对话列表是否展开
const historyExpanded = ref(true);
// 历史对话滚动容器（展开态）
const historyRef = ref<HTMLElement | null>(null);
// 退出登录请求中（防重复点击）
const logoutLoading = ref(false);
// 是否折叠
// 窄屏下自动折叠，点击展开按钮后以悬浮方式展开
const floating = computed(() => gtmStore.siderNarrow && gtmStore.siderFloatingOpen);
const collapsed = computed(() => (gtmStore.siderNarrow ? !gtmStore.siderFloatingOpen : gtmStore.siderCollapsed));
// 当前打开的会话
const activeSessionId = computed(() => (route.name === GTM_ROUTES.chat ? String(route.params.id || '') : ''));
// 头像文字
const avatarText = computed(() => (gtmStore.mscUser?.userName || 'G').slice(0, 1));
// 置顶会话 ID 集合
const pinnedSet = computed(() => new Set(gtmStore.pinnedIds));
// 最近对话分组：置顶会话独立成组并排在最前，其余按时间分组
const sessionGroups = computed(() => {
  const pinnedList = gtmStore.recentSessions.filter((session) => pinnedSet.value.has(session.id));
  const groups: { label: string; list: IChatSession[] }[] = pinnedList.length ? [{ label: '置顶', list: pinnedList }] : [];
  const unpinnedList = gtmStore.recentSessions.filter((session) => !pinnedSet.value.has(session.id));
  unpinnedList.forEach((session) => {
    const label = getSessionGroupLabel(session.updatedAt);
    const group = groups.find((item) => item.label === label);
    if (group) {
      group.list.push(session);
    } else {
      groups.push({ label, list: [session] });
    }
  });
  return groups;
});
// 已加载完全部且超过一页时提示"没有更多了"（只有一页时不提示）
const showNoMore = computed(() => !gtmStore.recentHasMore && gtmStore.recentPageNum > 1);

// 列表变化后，内容不足一屏（无法滚动）时自动补加载下一页
watch(
  () => [gtmStore.recentSessions.length, historyExpanded.value, collapsed.value],
  () => nextTick(fillHistoryIfShort),
);

// 路由切换后收起悬浮导航
watch(
  () => route.fullPath,
  () => gtmStore.closeFloatingSider(),
);

onMounted(() => {
  gtmStore.loadRecentSessions();
  loadLaunchTodayCount();
});
// 切换页面时刷新（进入竞品上新提醒后数量与列表保持一致）
watch(
  () => route.name,
  () => loadLaunchTodayCount(),
);

/**
 * 历史对话滚动：距底部小于阈值时加载下一页（展开态列表与收起态浮窗共用）
 * @param {Event} event 滚动事件
 */
function handleHistoryScroll(event: Event): void {
  const el = event.currentTarget as HTMLElement;
  if (el.scrollHeight - el.scrollTop - el.clientHeight < HISTORY_LOAD_THRESHOLD) {
    gtmStore.loadMoreRecentSessions();
  }
}

/**
 * 展开态列表内容不足一屏时继续加载，直到出现滚动条或没有更多
 */
function fillHistoryIfShort(): void {
  const el = historyRef.value;
  if (!el || !historyExpanded.value || gtmStore.recentMoreError) {
    return;
  }
  if (el.scrollHeight <= el.clientHeight) {
    gtmStore.loadMoreRecentSessions();
  }
}

/**
 * 新建对话：回到欢迎态
 */
function handleNewChat(): void {
  router.push({ name: GTM_ROUTES.chat, query: { t: String(Date.now()) } });
}

/**
 * 退出登录
 * @returns {Promise<void>} 完成
 */
async function handleLogout(): Promise<void> {
  if (logoutLoading.value) {
    return;
  }
  logoutLoading.value = true;
  try {
    await gtmStore.logout();
  } catch (error) {
    window.$message?.error('退出登录失败，请稍后重试');
  } finally {
    logoutLoading.value = false;
  }
}

/**
 * 打开历史会话
 * @param {string} id 会话 ID
 */
function openSession(id: string): void {
  router.push({ name: GTM_ROUTES.chat, params: { id } });
}
</script>

<style module lang="less">
.sider {
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  width: @gtm-sider-width;
  height: 100%;
  padding: 12px;
  background: @gtm-fill-1;
  transition: width 0.2s ease;
}

// 窄屏悬浮展开：脱离文档流，覆盖在内容区上方
.floating {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 100;
  box-shadow: @gtm-shadow-2;
}

.collapsed {
  width: @gtm-sider-collapsed-width;
  align-items: center;

  // 收起态（Figma 46:4282）：内边距 12、内容宽 36；展开按钮 / 新对话 / 菜单 / 历史对话为同一列，间距 2
  .head {
    justify-content: center;
    height: 38px;
    padding: 0;
  }

  // 收起态：展开按钮 / 新对话 / 菜单 / 历史对话为同一列，间距 2
  .body {
    gap: 2px;
    align-items: center;
    margin-top: 2px;
  }

  // 收起态：展开按钮与折叠菜单项同为 36×38 圆角 8，悬停显示背景
  .iconBtn {
    width: 36px;
    height: 38px;
    border-radius: @gtm-radius-8;
  }

  // 收起态宽度不足，头像与帮助按钮纵向排列；头像上方不显示分隔线
  .footer {
    flex-direction: column;
    padding-right: 0;
    padding-left: 0;
    border-top: none;
  }
}

// 收起态新对话：36×38 圆角 8（与折叠菜单项一致），无底色，悬停显示背景
.collapsedBtn {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 38px;
  padding: 0;
  color: @gtm-text-2;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-8;
  cursor: pointer;

  &:hover {
    background: @gtm-fill-3;
  }
}

.head {
  display: flex;
  align-items: center;
  gap: 8px;
  height: 48px;
  padding: 0 12px;
}

.name {
  flex: 1;
  .text-ellipsis();
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
}

.iconBtn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: @gtm-text-2;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-4;
  cursor: pointer;
  &:hover {
    background: @gtm-fill-3;
  }
}

.body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  min-height: 0;
  margin-top: 12px;
}

.newChat {
  border-radius: @gtm-radius-8;
}

.menu {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.divider {
  height: 1px;
  background: @gtm-border-2;
}

.history {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  .custom-scrollbar();
}

.historyTrigger {
  display: flex;
  justify-content: center;
  width: 100%;

  // 收起态仅悬停展示浮窗，图标不可点击
  button {
    cursor: default;
  }
}

// 浮窗（Figma sub-panel 46:7784）：宽 200 / 上下内边距 4 / 白底 / 1px #E5E6EB / 圆角 8 / shadow-2
// 高度自适应，最高 400，超出滚动
.popList {
  box-sizing: border-box;
  width: 200px;
  max-height: 400px;
  padding: 4px 8px 8px;
  overflow-y: auto;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-8;
  box-shadow: @gtm-shadow-2;
  .custom-scrollbar();
}

// 标题：13px 加粗 / 行高 20 / text-1
.popTitle {
  padding: 8px;
  font-size: 13px;
  font-weight: 600;
  line-height: 20px;
  color: @gtm-text-1;
}

.popGroups {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.popGroup {
  display: flex;
  flex-direction: column;
}

// 分组名：12px / 行高 20 / text-3
.popGroupLabel {
  padding: 0 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-3;
}

// 会话：14px / 行高 22 / text-2 / 上下内边距 4 / 圆角 8
.popItem {
  display: block;
  width: 100%;
  padding: 4px 8px;
  .text-ellipsis();
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-2;
  text-align: left;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-8;
  cursor: pointer;

  &:hover {
    background: @gtm-fill-2;
  }
}

.popItemActive {
  color: @gtm-text-1;
  background: @gtm-fill-2;
}

.groupHead {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 8px 8px;
  font-size: @gtm-font-12;
  font-weight: 600;
  line-height: 20px;
  color: @gtm-text-3;
}

.groupToggle {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0;
  font-size: inherit;
  font-weight: inherit;
  color: inherit;
  background: transparent;
  border: none;
  cursor: pointer;
}

.more {
  padding: 0;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
  background: transparent;
  border: none;
  cursor: pointer;

  &:hover {
    color: @gtm-primary;
  }
}

.groupLabel {
  padding: 8px 8px 4px;
  font-size: @gtm-font-12;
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
  padding: 12px 8px 0;
  border-top: 1px solid @gtm-border-2;
}

.avatar {
  flex-shrink: 0;
  color: @gtm-white;
  background: @gtm-primary;
}

.user {
  display: block;
  flex: 1;
  min-width: 0;
}

.help {
  flex-shrink: 0;
}

// 收起 / 展开侧边栏图标：16×16，颜色随按钮文字色（与菜单图标一致 @gtm-text-2）
.layoutIcon {
  display: block;
  width: 16px;
  height: 16px;
  background-color: currentColor;
  mask: url("@/assets/gtm/layout.png") center / contain no-repeat;
}

// 帮助图标：48×48 的 3 倍图 → 16×16
.helpIcon {
  display: block;
  width: 16px;
  height: 16px;
}

.userTrigger {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0;
  text-align: left;
  background: transparent;
  border: none;
  cursor: pointer;
}

.userMenu {
  min-width: 160px;
  padding: 6px;
  overflow: hidden;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 12px;
  box-shadow: @gtm-shadow-2;
}

.adminEntry {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 40px;
  padding: 0 16px 0 12px;
  font-size: @gtm-font-14;
  line-height: 1;
  color: @gtm-text-1;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-8;
  cursor: pointer;
  &:hover {
    background: @gtm-fill-2;
  }
}
.logoutIcon {
  width: 16px;
  height: 16px;
}

.logout {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  height: 40px;
  padding: 0 16px 0 12px;
  font-size: @gtm-font-14;
  line-height: 1;
  color: @gtm-danger;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-8;
  cursor: pointer;

  &:hover {
    background: @gtm-danger-bg-5;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}

.userLine {
  display: flex;
  align-items: center;
  gap: 6px;
}

.userName {
  .text-ellipsis();
  font-size: @gtm-font-14;
  color: @gtm-text-1;
}

.userTag {
  flex-shrink: 0;
  padding: 0 6px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-purple;
  background: @gtm-purple-bg;
  border-radius: @gtm-radius-4;
}

.userPost {
  .text-ellipsis();
  display: block;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
// 菜单分组分隔线（我品经营 / 竞品监控）
.menuDivider {
  height: 1px;
  margin: 4px 8px;
  background: @gtm-border-2;
}
</style>
