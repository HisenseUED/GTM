<template>
  <div :class="$style.wrap">
    <div
      v-if="error"
      :class="$style.state"
      role="alert"
    >
      <n-icon
        :size="32"
        :class="$style.errorIcon"
      >
        <warning-alt />
      </n-icon>
      <span>{{ errorText || GTM_TIPS.loadFailed }}</span>
      <n-button
        size="small"
        @click="emit('retry')"
      >
        重试
      </n-button>
    </div>
    <gtm-empty
      v-else-if="empty && !loading"
      :size="emptySize"
      :description="emptyText"
      :class="emptySize === 'small' && $style.empty"
    />
    <div
      v-else
      :class="loading && $style.placeholder"
    >
      <slot />
    </div>
    <!-- 加载遮罩：不包裹内容，避免 NSpin 的 --n-color 变量污染内部原生按钮背景 -->
    <div
      v-if="loading && !error"
      :class="$style.mask"
      aria-busy="true"
    >
      <n-spin size="small" />
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 模块加载状态容器：加载中 / 加载失败（可重试）/ 空状态 / 内容
 */
import { NButton, NIcon, NSpin } from 'naive-ui';
import { WarningAlt } from '@vicons/carbon';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import GtmEmpty from './gtm-empty.vue';

interface Props {
  loading: boolean; // 加载中
  error?: string; // 错误信息
  errorText?: string; // 自定义错误提示
  empty?: boolean; // 是否为空
  emptyText?: string; // 空状态文案
  emptySize?: 'small' | 'large'; // 空状态规格
}

withDefaults(defineProps<Props>(), { error: '', errorText: '', empty: false, emptyText: '', emptySize: 'small' });
const emit = defineEmits<{
  (e: 'retry'): void;
}>();
</script>

<style module lang="less">
.wrap {
  position: relative;
}

.state {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 8px;
  min-height: 160px;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}

.errorIcon {
  color: @gtm-warning;
}

// 小号空状态（设计稿：高度 110px / 白底 / 圆角 12，用于直接放在灰底卡片上；大号空状态保持透明）
.empty {
  min-height: 110px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}

.placeholder {
  min-height: 120px;
}

.mask {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  justify-content: center;
  align-items: center;
  background: rgba(255, 255, 255, 0.6);
}
</style>
