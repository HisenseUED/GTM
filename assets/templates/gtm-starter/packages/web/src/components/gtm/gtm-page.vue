<template>
  <div ref="scrollRef" :class="$style.page">
    <!-- 页面标题栏 -->
    <header :class="$style.header">
      <div :class="$style.titleRow">
        <h1 :class="$style.title">{{ title }}</h1>
        <!-- 数据更新备注：灰色框，hover 显示跳转图标，点击滑到页面底部的数据更新时间模块 -->
        <button v-if="note" type="button" :class="$style.noteChip" :title="'查看详细更新时间'" @click="scrollToDataSource">
          <span>{{ note }}</span>
          <n-icon :class="$style.noteIcon" :size="14"><arrow-down /></n-icon>
        </button>
        <slot name="title-extra" />
        <div :class="$style.actions">
          <slot name="actions" />
        </div>
      </div>
      <p v-if="desc" :class="$style.desc">
        {{ desc }}
      </p>
      <slot name="header-bottom" />
    </header>

    <!-- 页面主体 -->
    <div :class="$style.body">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 二级页面骨架：标题 + 描述 + 右上角操作 + 滚动主体；keep-alive 返回时恢复滚动位置
 */
import { onActivated, onDeactivated, ref } from 'vue';
import { NIcon } from 'naive-ui';
import { ArrowDown } from '@vicons/carbon';
import { scrollToDataSource } from '@chatbi/shared/utils/gtm-scroll';

interface Props {
  title: string; // 页面标题
  desc?: string; // 描述/提示文本
  note?: string; // 数据更新备注（标题右侧灰色框，点击滑到底部数据更新时间）
}

defineProps<Props>();

// 滚动容器
const scrollRef = ref<HTMLElement | null>(null);
// 离开时的滚动位置
const scrollTop = ref(0);

onDeactivated(() => {
  scrollTop.value = scrollRef.value?.scrollTop || 0;
});

onActivated(() => {
  if (scrollRef.value) {
    scrollRef.value.scrollTop = scrollTop.value;
  }
});
</script>

<style module lang="less">
.page {
  height: 100%;
  overflow-y: auto;
  .custom-scrollbar();
}

.header {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 16px @gtm-page-padding 8px;
  background: @gtm-white;
  border-bottom: 1px solid @gtm-border-2;
}

.titleRow {
  display: flex;
  align-items: center;
  gap: 8px;
}

.title {
  margin: 0;
  font-size: @gtm-font-20;
  font-weight: 600;
  line-height: 28px;
  color: @gtm-text-1;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-left: auto;
}

.desc {
  margin: 0;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-3;
}

.noteChip {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  font-family: inherit;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-2;
  white-space: nowrap;
  cursor: pointer;
  background: @gtm-fill-2;
  border: 0;
  border-radius: @gtm-radius-4;

  // 跳转图标：默认宽度为 0（灰框紧贴文字宽度），hover / 键盘聚焦时展开并显示为黑色
  .noteIcon {
    display: inline-flex;
    max-width: 0;
    margin-left: 0;
    overflow: hidden;
    color: @gtm-text-1;
    opacity: 0;
    transition: max-width 0.15s, margin-left 0.15s, opacity 0.15s;
  }

  &:hover .noteIcon,
  &:focus-visible .noteIcon {
    max-width: 14px;
    margin-left: 4px;
    opacity: 1;
  }

  &:hover {
    color: @gtm-text-1;
  }
}

.body {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px @gtm-page-padding @gtm-page-padding;
}
</style>
