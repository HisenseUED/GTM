<template>
  <!-- 预警行操作（Figma）：详情 / 处理 / 忽略 始终展示，不可操作时置灰禁用 -->
  <div :class="$style.actions">
    <n-button text size="small" :theme-overrides="PRIMARY_TEXT_THEME" @click="emit('detail')"> 详情 </n-button>
    <n-button
      text
      size="small"
      :disabled="!operable"
      :theme-overrides="PRIMARY_TEXT_THEME"
      @click="emit('process')"
    >
      处理
    </n-button>
    <n-popconfirm
      :disabled="!ignorable"
      positive-text="忽略"
      negative-text="取消"
      @positive-click="emit('ignore')"
    >
      <template #trigger>
        <n-button
          text
          size="small"
          :disabled="!ignorable"
          :loading="ignoring"
          :theme-overrides="DANGER_TEXT_THEME"
        >
          {{ status === 'ignored' ? '已忽略' : '忽略' }}
        </n-button>
      </template>
      忽略后不再提醒，并标记为已忽略
    </n-popconfirm>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 预警行操作：详情始终可用；待处理 / 处理中可处理、忽略；已处理 / 已忽略 / 无状态时处理与忽略禁用（已忽略显示「已忽略」）
 */
import { computed } from 'vue';
import { NButton, NPopconfirm } from 'naive-ui';
import type { ButtonProps } from 'naive-ui';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import type { ProcessStatus } from '@chatbi/shared/types/gtm';

interface Props {
  status: ProcessStatus | null; // 处理状态
  ignoring?: boolean; // 忽略请求中
}

// 主色文字按钮（详情 / 处理）：正常 primary-6 #00AAA6，禁用 primary-3 #79DDD1
const PRIMARY_TEXT_THEME: ButtonProps['themeOverrides'] = {
  textColorText: C.primary,
  textColorTextHover: C.primaryHover,
  textColorTextPressed: C.primaryHover,
  textColorTextFocus: C.primary,
  textColorTextDisabled: C.primaryDisabled,
  opacityDisabled: '1',
};

// 红色文字按钮（忽略）：正常 danger-6 #F53F3F，禁用 danger-3 #FBACA3
const DANGER_TEXT_THEME: ButtonProps['themeOverrides'] = {
  textColorText: C.danger,
  textColorTextHover: C.dangerHover,
  textColorTextPressed: C.dangerPressed,
  textColorTextFocus: C.danger,
  textColorTextDisabled: C.dangerBorderLight,
  opacityDisabled: '1',
};

const props = withDefaults(defineProps<Props>(), { ignoring: false });
const emit = defineEmits<{
  (e: 'detail'): void;
  (e: 'process'): void;
  (e: 'ignore'): void;
}>();

// 是否可处理 / 忽略：待处理、处理中
const operable = computed(() => props.status === 'pending' || props.status === 'processing');
// 是否可忽略：后端状态机仅放开「待处理 → 已忽略」，其余状态返回 409
const ignorable = computed(() => props.status === 'pending');
</script>

<style module lang="less">
.actions {
  display: flex;
  gap: 12px;
}
</style>
