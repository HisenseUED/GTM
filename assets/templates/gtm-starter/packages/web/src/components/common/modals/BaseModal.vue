<template>
  <NModal
    v-model:show="visible"
    preset="card"
    :style="modalStyle"
    :header-style="headerStyle"
    :content-style="contentStyle"
    :auto-focus="autoFocus"
    :closable="closable"
    :onClose="handleCancel"
  >
    <template #header>
      <div class="base-modal-header">
        <SvgImg v-if="icon" :name="icon" :size="24" class="modal-icon" />
        <span class="modal-title">{{ title }}</span>
      </div>
    </template>
    <div class="base-modal-content">
      <div class="modal-body">
        <slot name="body">
          <slot></slot>
        </slot>
      </div>
      <footer class="modal-footer" v-if="showFooter">
        <NSpace justify="end">
          <NButton v-if="showCancel" class="button cancel" type="info" @click="handleCancel">
            {{ resolvedCancelText }}
          </NButton>
          <slot name="footer-buttons"></slot>
          <NButton
            v-if="showConfirm"
            class="button"
            :type="confirmButtonType"
            :disabled="confirmDisabled"
            :loading="confirmButtonLoading"
            @click="handleConfirm"
          >
            {{ resolvedConfirmText }}
          </NButton>
        </NSpace>
      </footer>
    </div>
  </NModal>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { NModal, NButton, NSpace } from 'naive-ui';
import { useI18n } from 'vue-i18n';

interface Props {
  visible: boolean;
  title: string;
  width?: string | number;
  maxWidth?: string;
  height?: string;
  top?: string | number;
  icon?: string;
  closable?: boolean;
  autoFocus?: boolean;
  showFooter?: boolean;
  showCancel?: boolean;
  showConfirm?: boolean;
  cancelText?: string;
  confirmText?: string;
  confirmButtonType?: 'primary' | 'error' | 'warning' | 'success' | 'info';
  confirmDisabled?: boolean;
  confirmButtonLoading?: boolean;
  headerPadding?: string;
  contentPadding?: string;
  titleFontSize?: string;
}

const props = withDefaults(defineProps<Props>(), {
  width: '480px',
  maxWidth: '90%',
  height: '',
  top: '',
  icon: '',
  closable: true,
  autoFocus: false,
  showFooter: true,
  showCancel: true,
  showConfirm: true,
  cancelText: '',
  confirmText: '',
  confirmButtonType: 'primary',
  confirmDisabled: false,
  confirmButtonLoading: false,
  headerPadding: '21px 16px',
  contentPadding: '0 16px',
  titleFontSize: '16px',
});

const emit = defineEmits<{
  (e: 'update:visible', visible: boolean): void;
  (e: 'cancel'): void;
  (e: 'confirm'): void;
}>();

const { t } = useI18n();

// 按钮文案：优先用 props 传入值，未传时使用国际化默认值
const resolvedCancelText = computed(() => props.cancelText || t('button.cancel'));
const resolvedConfirmText = computed(() => props.confirmText || t('button.confirm'));

// 关闭按钮叉号颜色由 global.less 全局覆盖（.n-modal .n-card-header__close）

const visible = computed({
  get() {
    return props.visible;
  },
  set(value: boolean) {
    emit('update:visible', value);
  },
});

const modalStyle = computed(() => {
  const style: Record<string, string> = {
    width: typeof props.width === 'number' ? `${props.width}px` : props.width,
    maxWidth: props.maxWidth,
    borderRadius: '8px',
  };
  if (props.height) {
    style.height = props.height;
  }
  // 当传入 top 时，设置固定顶部距离
  if (props.top) {
    style.top = typeof props.top === 'number' ? `${props.top}px` : props.top;
    style.marginTop = '0';
  }
  return style;
});

const headerStyle = computed(() => ({
  padding: props.headerPadding,
  fontSize: props.titleFontSize,
  lineHeight: '22px',
}));

const contentStyle = computed(() => ({
  padding: props.contentPadding,
}));

const handleCancel = () => {
  emit('cancel');
  visible.value = false;
};

const handleConfirm = () => {
  emit('confirm');
};
</script>

<style scoped lang="less">
.base-modal-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.modal-icon {
  flex-shrink: 0;
}

.modal-title {
  font-weight: 600;
}

.modal-body {
  // 默认样式，可被覆盖
}

.modal-footer {
  height: 64px;
  padding: 16px;
  .button {
    height: 32px;
    font-weight: 500;
    // border: none;
  }
  .button.cancel {
    color: #000000;
  }
}
</style>
