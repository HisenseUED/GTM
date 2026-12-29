<template>
  <!-- 刷新：绿色纯图标按钮，悬停提示"刷新" -->
  <n-tooltip>
    <template #trigger>
      <n-button
        text
        size="small"
        :class="$style.refresh"
        :loading="loading"
        aria-label="刷新"
        @click="emit('refresh')"
      >
        <template #icon>
          <img :class="$style.icon" :src="freshIcon" alt="" aria-hidden="true" />
        </template>
      </n-button>
    </template>
    刷新
  </n-tooltip>
</template>

<script setup lang="ts">
/*
 * @Description: 页面刷新按钮：绿色纯图标 + 悬停提示，三个功能页右上角共用
 */
import { NButton, NTooltip } from 'naive-ui';
import freshIcon from '@/assets/gtm/fresh.png';

interface Props {
  loading?: boolean; // 刷新中
}

withDefaults(defineProps<Props>(), { loading: false });
const emit = defineEmits<{
  (e: 'refresh'): void;
}>();
</script>

<style module lang="less">
.refresh {
  flex-shrink: 0;
  color: @gtm-primary;
}

// 刷新图标：48×48 的 3 倍图 → 16×16
.icon {
  display: block;
  width: 16px;
  height: 16px;
}
</style>
