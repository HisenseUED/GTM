<template>
  <div :class="$style.wrap">
    <div v-if="error" :class="$style.state" role="alert">
      <van-icon name="warning-o" size="28" :color="C.warning" />
      <span>{{ errorText || GTM_TIPS.loadFailed }}</span>
      <van-button size="small" @click="emit('retry')"> 重试 </van-button>
    </div>
    <gtm-empty v-else-if="empty && !loading" compact :text="emptyText || undefined" />
    <div v-else :class="loading && $style.placeholder">
      <slot />
    </div>
    <div v-if="loading && !error" :class="$style.mask">
      <van-loading size="20" :color="C.primary5" />
    </div>
  </div>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端模块状态容器：加载中 / 加载失败（可重试）/ 空状态 / 内容
 */
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { GTM_TIPS } from '@chatbi/shared/constants/gtm';
import GtmEmpty from './gtm-empty.vue';

interface Props {
  loading: boolean; // 加载中
  error?: string; // 错误
  errorText?: string; // 自定义错误文案
  empty?: boolean; // 是否为空
  emptyText?: string; // 空态文案
}

withDefaults(defineProps<Props>(), { error: '', errorText: '', empty: false, emptyText: '' });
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
  align-items: center;
  gap: 8px;
  padding: 24px 0;
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}

.placeholder {
  min-height: 96px;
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
