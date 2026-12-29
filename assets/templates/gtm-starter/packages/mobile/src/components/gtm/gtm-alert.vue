<template>
  <!-- 全局提示（统一样式，同 PC）：图标 + 文案，1px 语义色描边 + 浅色底，圆角 8 -->
  <div :class="[$style.alert, $style[type]]" :role="type === 'error' ? 'alert' : 'status'">
    <component :is="iconMap[type]" :size="16" :class="$style.icon" />
    <div :class="$style.main"><slot /></div>
    <button v-if="closable" type="button" :class="$style.close" aria-label="关闭提示" @click="emit('close')">
      <icon-close :size="14" />
    </button>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端全局提示条：info / warning / success / error，图标、描边、底色随类型，文字 text-1
 */
import {
  IconCheckCircle,
  IconClose,
  IconCloseCircle,
  IconExclamationCircle,
  IconInfoCircle,
} from '@arco-design/web-vue/es/icon';
type AlertType = 'info' | 'warning' | 'success' | 'error';
interface Props {
  type?: AlertType; // 类型
  closable?: boolean; // 是否可关闭
}
withDefaults(defineProps<Props>(), { type: 'info', closable: false });
const emit = defineEmits<{ (e: 'close'): void }>();
const iconMap = {
  info: IconInfoCircle,
  warning: IconExclamationCircle,
  success: IconCheckCircle,
  error: IconCloseCircle,
};
</script>
<style module lang="less">
.alert {
  display: flex;
  gap: 8px;
  align-items: flex-start;
  padding: 9px 12px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-1;
  border: 1px solid;
  border-radius: 8px;
}
.icon {
  flex-shrink: 0;
  margin-top: 1px;
}
.main {
  flex: 1;
  min-width: 0;
}
.close {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  padding: 0;
  color: @gtm-text-3;
  background: none;
  border: none;
}
.info {
  background: @gtm-link-bg;
  border-color: @gtm-link;
  .icon {
    color: @gtm-link;
  }
}
.warning {
  background: @gtm-warning-bg;
  border-color: @gtm-warning;
  .icon {
    color: @gtm-warning;
  }
}
.success {
  background: @gtm-success-bg;
  border-color: @gtm-success;
  .icon {
    color: @gtm-success;
  }
}
.error {
  background: @gtm-danger-bg;
  border-color: @gtm-danger;
  .icon {
    color: @gtm-danger;
  }
}
</style>
