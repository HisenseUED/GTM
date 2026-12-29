<template>
  <!-- 顶栏（Figma 移动端/菜单栏）：菜单 | 标题 | 右侧操作 -->
  <header :class="$style.bar">
    <button type="button" :class="[$style.action, $style.circle]" aria-label="打开菜单" @click="emit('menu')">
      <gtm-icon name="menu" :size="20" />
    </button>
    <!-- 标题 + 副标题（数据更新时间，位于标题正下方） -->
    <div :class="[$style.heading, subtitle && $style.withSub]">
      <span :class="$style.title">{{ title }}</span>
      <span v-if="subtitle" :class="$style.subtitle">{{ subtitle }}</span>
    </div>

    <!-- 对话页：新对话 -->
    <button
      v-if="mode === 'chat'"
      type="button"
      :class="[$style.action, $style.circle]"
      aria-label="新对话"
      @click="emit('new-chat')"
    >
      <gtm-icon name="new-chat" :size="20" />
    </button>

    <!-- 功能页：导出 | 刷新 -->
    <div v-else-if="mode === 'tools'" :class="[$style.action, $style.pill]">
      <button v-if="canExport" type="button" :class="$style.tool" aria-label="导出" @click="emit('export')">
        <gtm-icon name="download" :size="20" />
      </button>
      <span v-if="canExport" :class="$style.divider" />
      <button type="button" :class="$style.tool" aria-label="刷新" :disabled="refreshing" @click="emit('refresh')">
        <gtm-icon name="refresh" :size="20" :class="refreshing && $style.spin" />
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
/*
 * @Description: GTM 移动端顶栏（Figma 移动端/菜单栏）：毛玻璃圆形菜单按钮 + 标题 + 右侧操作（新对话 / 导出+刷新）
 */
import GtmIcon from './gtm-icon.vue';

interface Props {
  title: string; // 标题
  subtitle?: string; // 副标题：标题正下方的浅色小字（功能页展示数据更新时间）
  mode?: 'chat' | 'tools' | 'none'; // 右侧操作：chat 新对话 / tools 导出+刷新 / none 无
  canExport?: boolean; // 是否展示导出
  refreshing?: boolean; // 刷新中
}

withDefaults(defineProps<Props>(), { subtitle: '', mode: 'none', canExport: false, refreshing: false });
const emit = defineEmits<{
  (e: 'menu'): void;
  (e: 'new-chat'): void;
  (e: 'export'): void;
  (e: 'refresh'): void;
}>();
</script>

<style module lang="less">
.bar {
  display: flex;
  flex-shrink: 0;
  // 顶部对齐：按钮与主标题位置固定，副标题换行时只向下撑高顶栏
  align-items: flex-start;
  gap: 12px;
  // 最小高度 60
  min-height: calc(60px + env(safe-area-inset-top));
  padding: env(safe-area-inset-top) 16px 0;
}

.heading {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  // 无副标题：标题在 60 高的行内垂直居中
  min-height: 60px;
  min-width: 0;
}

// 有副标题：主标题顶部固定（与单行副标题的页面一致），副标题换行向下延伸
.withSub {
  justify-content: flex-start;
  padding: 10px 0;
}
.title {
  min-width: 0;
  .text-ellipsis();
  font-size: @gtm-font-16;
  font-weight: 500;
  line-height: 22px;
  color: @gtm-text-1;
}

// 副标题：12px / 行高 18 / 浅灰，放不下时换行展示
.subtitle {
  font-size: @gtm-font-12;
  overflow-wrap: anywhere;
  line-height: 18px;
  color: @gtm-text-3;
}
// 毛玻璃操作按钮（Figma action：白 65% + 渐变描边 + 轻阴影）
.action {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  height: 40px;
  // 在 60 高的首行内垂直居中，不随副标题换行下移
  margin-top: 10px;
  padding: 0;
  color: @gtm-text-1;
  background: rgba(255, 255, 255, 0.65);
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 999px;
  box-shadow: 0 4px 12px -3px rgba(0, 0, 0, 0.1);
  -webkit-backdrop-filter: blur(32px);
  backdrop-filter: blur(32px);
}

.circle {
  justify-content: center;
  width: 40px;
}

.pill {
  gap: 0;
}

.tool {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 44px;
  height: 100%;
  padding: 0;
  color: inherit;
  background: transparent;
  border: none;
}

.divider {
  width: 1px;
  height: 16px;
  background: @gtm-border-2;
}

.spin {
  animation: gtm-nav-spin 1s linear infinite;
}

@keyframes gtm-nav-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
