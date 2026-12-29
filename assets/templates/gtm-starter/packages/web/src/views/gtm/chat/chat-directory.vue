<template>
  <!-- 对话目录（移植自 ChatBI ConversationView）：问题 ≥ 2 且右侧有空位时显示，默认竖排短横线，悬浮展开问题列表 -->
  <nav
    v-if="visible"
    :class="$style.directory"
    aria-label="对话目录"
    @mouseenter="expanded = true"
    @mouseleave="expanded = false"
  >
    <!-- 默认：竖排短横线，当前问题为主色 -->
    <div v-if="!expanded" :class="$style.dots">
      <span
        v-for="item in items"
        :key="item.key"
        :class="[$style.dot, activeKey === item.key && $style.dotActive]"
      />
    </div>
    <!-- 展开：问题列表卡片，点击定位到对应问题 -->
    <div v-else :class="$style.card">
      <div :class="$style.list">
        <button
          v-for="item in items"
          :key="item.key"
          type="button"
          :class="[$style.item, activeKey === item.key && $style.itemActive]"
          @click="handleJump(item.key)"
        >
          <n-tooltip placement="left" :show="!!tooltipShow[item.key]">
            <template #trigger>
              <span
                data-no-ellipsis-tip
                :class="$style.text"
                @mouseenter="handleTextEnter(item.key, $event)"
                @mouseleave="tooltipShow[item.key] = false"
              >
                {{ item.title }}
              </span>
            </template>
            <span :class="$style.tooltip">{{ item.title }}</span>
          </n-tooltip>
          <span :class="$style.indicator" />
        </button>
      </div>
    </div>
  </nav>
</template>

<script setup lang="ts">
/*
 * @Description: 对话目录：按滚动位置高亮当前问题，点击平滑定位；右侧空白不足时隐藏，避免遮挡对话内容
 */
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import { NTooltip } from 'naive-ui';

export interface IDirectoryItem {
  key: string; // 唯一标识，同时作为问题节点的 DOM id
  title: string; // 问题原文
}

interface Props {
  items: IDirectoryItem[]; // 用户问题列表
  scrollEl: HTMLElement | null; // 消息滚动容器
}

// 目录距右侧距离 + 短横线区域宽度 + 与内容的安全间距
const REQUIRED_SPACE = 16 + 36 + 8;
// 选中判定线距滚动容器顶部的高度占比
const ACTIVE_LINE_RATIO = 0.3;
// 点击后暂停自动同步的时长（等平滑滚动结束，避免中途跳选）
const SYNC_LOCK_MS = 800;
// 滚动同步节流间隔
const SYNC_INTERVAL = 120;
// 判定已到底部的容差
const BOTTOM_THRESHOLD = 4;

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'jump'): void;
}>();

// 当前选中项
const activeKey = ref('');
// 是否悬浮展开
const expanded = ref(false);
// 右侧空白是否放得下目录
const hasSpace = ref(true);
// 目录项气泡显隐（仅文本被截断时显示）
const tooltipShow = ref<Record<string, boolean>>({});

// 问题 ≥ 2 且有空位时显示
const visible = computed(() => props.items.length >= 2 && hasSpace.value);

let resizeObserver: ResizeObserver | null = null;
let syncLockUntil = 0;
let lastSyncAt = 0;
let trailingTimer: ReturnType<typeof setTimeout> | undefined;
let rafId = 0;

// 滚动容器变化：绑定滚动与尺寸监听
watch(
  () => props.scrollEl,
  (el, oldEl) => {
    oldEl?.removeEventListener('scroll', scheduleSync);
    resizeObserver?.disconnect();
    if (!el) {
      return;
    }
    el.addEventListener('scroll', scheduleSync, { passive: true });
    resizeObserver = new ResizeObserver(measureSpace);
    resizeObserver.observe(el);
    measureSpace();
  },
  { immediate: true },
);

// 问题数量变化（发送新问题、加载历史）后重新校准
watch(
  () => props.items.length,
  () => nextTick(() => {
    measureSpace();
    scheduleSync();
  }),
);

onUnmounted(() => {
  props.scrollEl?.removeEventListener('scroll', scheduleSync);
  resizeObserver?.disconnect();
  if (rafId) {
    cancelAnimationFrame(rafId);
  }
  if (trailingTimer !== undefined) {
    clearTimeout(trailingTimer);
  }
});

/**
 * 计算对话内容右侧到滚动容器右边缘的空白，不够放下短横线时隐藏目录（展开卡片属于临时浮层，允许覆盖内容）
 */
function measureSpace(): void {
  const el = props.scrollEl;
  const content = el?.firstElementChild;
  if (!el || !(content instanceof HTMLElement)) {
    return;
  }
  const rest = el.getBoundingClientRect().right - content.getBoundingClientRect().right;
  hasSpace.value = rest >= REQUIRED_SPACE;
  if (!hasSpace.value) {
    expanded.value = false;
  }
}

/**
 * 按滚动位置同步选中项：取判定线上方最后一个问题；已到底部时选中最后一项
 */
function syncActive(): void {
  const el = props.scrollEl;
  const list = props.items;
  if (!visible.value || !el || !list.length || Date.now() < syncLockUntil) {
    return;
  }
  // 已到底部：末尾问答可能太短压不到判定线，直接选中最后一项
  if (el.scrollHeight - el.scrollTop - el.clientHeight <= BOTTOM_THRESHOLD) {
    activeKey.value = list[list.length - 1].key;
    return;
  }
  const { top, height } = el.getBoundingClientRect();
  const activeLine = top + height * ACTIVE_LINE_RATIO;
  let currentKey = list[0].key;
  // 问题按顺序排列，遇到第一个在判定线下方的即可停止
  list.some((item) => {
    const node = document.getElementById(item.key);
    if (node && node.getBoundingClientRect().top > activeLine) {
      return true;
    }
    if (node) {
      currentKey = item.key;
    }
    return false;
  });
  activeKey.value = currentKey;
}

/**
 * 在下一帧执行同步，合并同一帧内的重复调度
 */
function runSync(): void {
  if (rafId) {
    return;
  }
  rafId = requestAnimationFrame(() => {
    rafId = 0;
    lastSyncAt = Date.now();
    syncActive();
  });
}

/**
 * 节流 + 尾部补算：滚动中最多每 SYNC_INTERVAL 计算一次，滚动停止后再校准一次
 */
function scheduleSync(): void {
  if (trailingTimer !== undefined) {
    clearTimeout(trailingTimer);
  }
  trailingTimer = setTimeout(() => {
    trailingTimer = undefined;
    runSync();
  }, SYNC_INTERVAL);
  if (Date.now() - lastSyncAt >= SYNC_INTERVAL) {
    runSync();
  }
}

/**
 * 文本被省略号截断时才显示完整问题气泡
 * @param {string} key 目录项
 * @param {MouseEvent} event 鼠标事件
 */
function handleTextEnter(key: string, event: MouseEvent): void {
  const target = event.currentTarget;
  if (target instanceof HTMLElement && target.scrollWidth > target.clientWidth) {
    tooltipShow.value[key] = true;
  }
}

/**
 * 点击目录项：锁定选中态并平滑滚动到对应问题
 * @param {string} key 目录项
 */
function handleJump(key: string): void {
  activeKey.value = key;
  // 平滑滚动途中不随途经的问题切换高亮
  syncLockUntil = Date.now() + SYNC_LOCK_MS;
  // 通知父级关闭自动跟随底部，避免流式输出把视口拉回底部
  emit('jump');
  document.getElementById(key)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>

<style module lang="less">
// 浮于对话区右侧垂直居中
.directory {
  position: absolute;
  top: 50%;
  right: 16px;
  z-index: 3;
  display: flex;
  align-items: flex-start;
  transform: translateY(-50%);
}

.dots {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 8px 12px;
  cursor: pointer;

  // 悬浮时未选中短横线转为文字主体色
  &:hover .dot:not(.dotActive) {
    background: @gtm-text-2;
  }
}

// 短横线：默认 fill-3
.dot {
  width: 12px;
  height: 3px;
  background: @gtm-fill-3;
  border-radius: 1.5px;
  transition: background 0.2s;
}

// 当前问题：主色
.dotActive {
  background: @gtm-primary;
}

// 展开卡片：宽 200 / 最高 256，超出滚动
.card {
  width: 200px;
  max-height: 256px;
  overflow: hidden;
  background: @gtm-white;
  border-radius: @gtm-radius-8;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
}

.list {
  max-height: 256px;
  padding: 8px 0;
  overflow-y: auto;
  .custom-scrollbar();
}

.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 6px 12px;
  text-align: left;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: background 0.15s;

  &:hover {
    background: @gtm-fill-1;
  }

  // 悬浮（未选中）：文字加深，短横线转为文字主体色
  &:hover:not(.itemActive) {
    .text {
      color: @gtm-text-1;
    }

    .indicator {
      background: @gtm-text-2;
    }
  }
}

// 当前问题：主色文字 + 主色短横线
.itemActive {
  .text {
    font-weight: 500;
    color: @gtm-primary;
  }

  .indicator {
    background: @gtm-primary;
  }
}

.text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  line-height: 1.4;
  color: @gtm-text-2;
  white-space: nowrap;
  text-overflow: ellipsis;
  transition: color 0.15s;
}

.indicator {
  flex-shrink: 0;
  width: 12px;
  height: 3px;
  margin-left: 8px;
  background: @gtm-fill-3;
  border-radius: 1.5px;
  transition: background 0.2s;
}

// 完整问题气泡：最宽 300
.tooltip {
  display: block;
  max-width: 300px;
  word-break: break-word;
}
</style>
