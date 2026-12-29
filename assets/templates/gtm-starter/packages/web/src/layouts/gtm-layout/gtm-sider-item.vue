<template>
  <n-tooltip placement="right" :disabled="!collapsed || !tooltip">
    <template #trigger>
      <button
        type="button"
        :aria-label="title"
        :aria-current="active ? 'page' : undefined"
        :class="[$style.item, active && $style.active, collapsed && $style.collapsed]"
        @click="emit('click')"
      >
        <!-- 图标：固定 16×16 居中容器，统一不同图标库的基线差异 -->
        <span :class="$style.icon">
          <img v-if="iconSrc" :src="iconSrc" width="16" height="16" alt="" aria-hidden="true" />
          <n-icon v-else :size="16"><component :is="icon" /></n-icon>
        </span>
        <span v-if="!collapsed" :class="$style.title">{{ title }}</span>
        <span v-if="badge && !collapsed" :class="$style.badge">{{ badge }}</span>
      </button>
    </template>
    {{ title }}
  </n-tooltip>
</template>

<script setup lang="ts">
/*
 * @Description: 侧边栏菜单项（折叠时仅展示图标 + 气泡提示）
 */
import type { Component } from 'vue';
import { NIcon, NTooltip } from 'naive-ui';

interface Props {
  title: string; // 菜单名称
  icon?: Component; // 图标组件
  iconSrc?: string; // 位图图标地址（优先于 icon）
  active: boolean; // 是否激活
  collapsed: boolean; // 是否折叠
  tooltip?: boolean; // 折叠时是否显示名称气泡（外层自带浮窗时关闭）
  badge?: string | number; // 右侧角标（如竞品上新数量）
}

withDefaults(defineProps<Props>(), { icon: undefined, iconSrc: '', tooltip: true, badge: '' });
const emit = defineEmits<{
  (e: 'click'): void;
}>();
</script>

<style module lang="less">
.item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  // 高度 38（Figma）：上下 9 + 行高 20
  padding: 9px 8px;
  font-size: @gtm-font-14;
  color: @gtm-text-2;
  background: transparent;
  border: none;
  border-radius: @gtm-radius-8;
  cursor: pointer;

  &:hover {
    background: @gtm-fill-3;
  }
}

// 选中态：文字与图标 #1D2129（Figma）
.active {
  color: @gtm-text-1;
  background: @gtm-white;
  box-shadow: @gtm-shadow-1;

  &:hover {
    background: @gtm-white;
  }
}

// 收起态（Figma 46:4282）：36×38 圆角 8，图标 16 居中
.collapsed {
  justify-content: center;
  width: 36px;
  height: 38px;
  padding: 0;
  border-radius: @gtm-radius-8;
}

// 图标容器：固定 16×16，水平垂直居中；抹平 Ant Design 图标的 vertical-align 与 inline-block 基线偏移
.icon {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  line-height: 1;

  img {
    display: block;
    width: 16px;
    height: 16px;
  }

  :global(.anticon) {
    display: flex;
    vertical-align: 0;
  }

  :global(.n-icon) {
    display: flex;
  }
}

.title {
  .text-ellipsis();
  line-height: 20px;
}
// 右侧角标：红底白字小圆角
.badge {
  min-width: 18px;
  padding: 0 6px;
  margin-left: auto;
  font-size: 11px;
  line-height: 18px;
  color: #fff;
  text-align: center;
  background: @gtm-danger;
  border-radius: 9px;
}
</style>
