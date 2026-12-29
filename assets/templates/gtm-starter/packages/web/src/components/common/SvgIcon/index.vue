<script setup lang="ts">
import { computed, useAttrs } from 'vue';
// import { Icon } from '@iconify/vue'
import { NIcon } from 'naive-ui';
interface Props {
  icon: object;
  size?: number;
  color?: string;
}

defineProps<Props>();

const attrs = useAttrs();

const bindAttrs = computed<{ class: string; style: string }>(() => ({
  class: (attrs.class as string) || '',
  style: (attrs.style as string) || '',
}));
</script>

<template>
  <NIcon :size="size" :color="color" v-bind="bindAttrs">
    <component :is="icon" />
    <!-- 动态渲染图标 -->
  </NIcon>
</template>
