<template>
  <!-- 统一浮窗菜单：点击触发元素后在其下方弹出，选项文字居左、无分割线，可置灰 -->
  <van-popover
    v-model:show="visible"
    :placement="placement"
    :actions="actions"
    :show-arrow="false"
    :offset="[0, -2]"
    @select="emit('select', $event)"
  >
    <template #reference>
      <slot />
    </template>
  </van-popover>
</template>
<script setup lang="ts">
/*
 * @Description: GTM 移动端浮窗菜单（基于 Vant Popover）：在触发图标下方弹出选项，文字居左、无分割线
 */
interface IPopoverAction {
  text: string; // 文案
  disabled?: boolean; // 是否置灰
  key?: string; // 业务标识
}
interface Props {
  actions: IPopoverAction[]; // 选项
  placement?: 'bottom' | 'bottom-start' | 'bottom-end' | 'top' | 'top-start' | 'top-end';
}
withDefaults(defineProps<Props>(), { placement: 'bottom-end' });
const visible = defineModel<boolean>('show', { default: false });
const emit = defineEmits<{
  (e: 'select', action: IPopoverAction): void;
}>();
</script>
<style lang="less">
// Vant Popover 的选项由其内部渲染，需全局覆盖；GTM 内仅此组件使用带选项的 Popover（表头提示浮窗不含选项）
.van-popover {
  .van-popover__content {
    border-radius: 12px;
    box-shadow: 0 4px 16px 0 rgba(0, 0, 0, 0.12);
  }
  .van-popover__action {
    width: auto;
    min-width: 132px;
    height: 44px;
    padding: 0 16px;
    font-size: 14px;
    color: @gtm-text-1;
    justify-content: flex-start;
    &::after {
      display: none;
    }
  }
  .van-popover__action-text {
    justify-content: flex-start;
    padding: 0;
    text-align: left;
    &::after {
      display: none;
    }
  }
  .van-popover__action--disabled {
    color: @gtm-text-3;
  }
}
</style>
