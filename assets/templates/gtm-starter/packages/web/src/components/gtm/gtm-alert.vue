<template>
  <!-- 全局提示（统一样式）：图标 + 文案，1px 语义色描边 + 浅色底，圆角 8；颜色随类型 -->
  <div :class="[$style.alert, $style[type]]" :role="type === 'error' ? 'alert' : 'status'">
    <component :is="iconMap[type]" :size="16" :class="$style.icon" />
    <div :class="$style.main">
      <div v-if="title" :class="$style.title">{{ title }}</div>
      <div :class="$style.content"><slot /></div>
    </div>
    <button v-if="closable" type="button" :class="$style.close" aria-label="关闭提示" @click="emit('close')">
      <icon-close :size="14" />
    </button>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 全局提示条：info / warning / success / error 四种语义，图标、描边、底色随类型，文字统一 text-1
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
  title?: string; // 标题（可选，加粗显示在内容上方）
  closable?: boolean; // 是否可关闭
}
withDefaults(defineProps<Props>(), { type: 'info', title: '', closable: false });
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
  gap: 10px;
  align-items: flex-start;
  padding: 11px 14px;
  font-size: 13px;
  line-height: 20px;
  color: @gtm-text-1;
  border: 1px solid;
  border-radius: 8px;
}
.icon {
  flex-shrink: 0;
  margin-top: 2px;
}
.main {
  flex: 1;
  min-width: 0;
}
.title {
  margin-bottom: 4px;
  font-weight: 600;
}
.close {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  padding: 0;
  color: @gtm-text-3;
  cursor: pointer;
  background: none;
  border: none;
  border-radius: 4px;
  &:hover {
    color: @gtm-text-1;
    background: rgba(0, 0, 0, 0.05);
  }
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
