<template>
  <!-- 空状态（Figma Empty）：占满父容器并垂直水平居中，插图 144 + 文案 14px -->
  <div :class="[$style.empty, compact && $style.compact]">
    <img :src="emptyImage" alt="" :class="$style.image" />
    <span :class="$style.text">{{ text }}</span>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端统一空状态：撑满父容器高度，内容垂直居中
 */
import emptyImage from '@/assets/empty.png';

interface Props {
  text?: string; // 文案
  compact?: boolean; // 紧凑模式（用于卡片 / 模块内嵌，插图缩小且不撑满高度）
}

withDefaults(defineProps<Props>(), { text: '暂无数据', compact: false });
</script>

<style module lang="less">
.empty {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  min-height: 160px;
}

.image {
  display: block;
  width: 144px;
  height: 144px;
}

// 紧凑：插图 96，不设最小高度，上下留白 12
.compact {
  height: auto;
  min-height: 0;
  padding: 12px 0;

  .image {
    width: 96px;
    height: 96px;
  }
}

// 文案：14px / 行高 20 / #86909C
.text {
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-3;
}
</style>
