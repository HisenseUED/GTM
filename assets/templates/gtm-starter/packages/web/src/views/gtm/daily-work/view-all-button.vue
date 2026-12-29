<template>
  <!-- 查看全部：主色文字按钮，前置外链图标 -->
  <n-button text size="small" :class="$style.link" @click="emit('click')">
    <template #icon>
      <img :class="$style.icon" :src="shareExternalIcon" alt="" aria-hidden="true" />
    </template>
    查看全部
  </n-button>
</template>

<script setup lang="ts">
/*
 * @Description: 每日重点工作各模块右上角「查看全部」按钮（主色文字 + 外链图标）
 */
import { NButton } from 'naive-ui';
import shareExternalIcon from '@/assets/gtm/share-external.png';

const emit = defineEmits<{
  (e: 'click'): void;
}>();
</script>

<style module lang="less">
.link {
  color: @gtm-primary;
}

// 外链图标：36×36 的 3 倍图 → 12×12
.icon {
  display: block;
  width: 12px;
  height: 12px;
}
</style>
