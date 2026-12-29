<template>
  <!-- 胶囊按钮（Figma 我品价格预警卡片）：三个按钮始终展示，已处理 / 已忽略时「处理」「忽略」置灰 -->
  <div v-if="variant === 'capsule'" :class="$style.capsules">
    <button type="button" :class="[$style.capsule, $style.capsulePrimary]" @click="emit('detail')">详情</button>
    <button
      type="button"
      :class="[$style.capsule, $style.capsulePrimary]"
      :disabled="!canOperate"
      @click="emit('process')"
    >
      处理
    </button>
    <button
      type="button"
      :class="[$style.capsule, $style.capsuleDefault]"
      :disabled="!canOperate"
      @click="confirmIgnore"
    >
      忽略
    </button>
  </div>
  <div v-else :class="$style.actions">
    <button type="button" :class="$style.detail" @click="emit('detail')">详情</button>
    <template v-if="status === 'pending'">
      <button type="button" :class="$style.process" @click="emit('process')">处理</button>
      <button type="button" :class="$style.ignore" @click="confirmIgnore">忽略</button>
    </template>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 预警操作：待处理展示 详情/处理/忽略（忽略需确认），其余状态仅展示详情
 */
import { computed } from 'vue';
import { showConfirmDialog } from 'vant';
import type { ProcessStatus } from '@chatbi/shared/types/gtm';

interface Props {
  status: ProcessStatus | null; // 处理状态
  variant?: 'text' | 'capsule'; // 展示形式：文字按钮 / 胶囊按钮
}

const props = withDefaults(defineProps<Props>(), { variant: 'text' });

// 胶囊形式下「处理」「忽略」是否可操作：已处理、已忽略时置灰
const canOperate = computed(() => props.status !== 'processed' && props.status !== 'ignored');
const emit = defineEmits<{
  (e: 'detail'): void;
  (e: 'process'): void;
  (e: 'ignore'): void;
}>();

/**
 * 忽略确认
 * @returns {Promise<void>} 完成
 */
async function confirmIgnore(): Promise<void> {
  try {
    await showConfirmDialog({ title: '忽略预警', message: '忽略后不再提醒，并标记为已忽略' });
    emit('ignore');
  } catch (error) {
    // 用户取消
  }
}
</script>

<style module lang="less">
.actions {
  display: flex;
  gap: 12px;

  button {
    padding: 0;
    font-size: @gtm-font-12;
    background: transparent;
    border: none;
  }
}

// 胶囊按钮组：三个按钮等宽，间距 12
.capsules {
  display: flex;
  gap: 12px;
}

// 胶囊按钮：高 32 / 圆角 16 / 0.5px 描边 / 12px 中粗
.capsule {
  flex: 1;
  height: 32px;
  padding: 0;
  font-size: @gtm-font-12;
  font-weight: 500;
  line-height: 18px;
  background: transparent;
  border: 0.5px solid;
  border-radius: 16px;

  &:disabled {
    opacity: 0.4;
  }
}

.capsulePrimary {
  color: @gtm-primary-5;
  border-color: @gtm-primary-5;
}

.capsuleDefault {
  color: @gtm-text-1;
  border-color: @gtm-border-3;
}

.detail {
  color: @gtm-primary;
}

.process {
  color: @gtm-warning;
}

.ignore {
  color: @gtm-text-3;
}
</style>
