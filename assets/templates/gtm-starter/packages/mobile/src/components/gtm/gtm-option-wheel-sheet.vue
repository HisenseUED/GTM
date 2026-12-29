<template>
  <!-- 单列滚轮选择底部弹窗（Figma 上市时间）：标题 + 关闭 + 滚轮 + 通栏「确定」 -->
  <gtm-sheet :show="show" :title="title" @update:show="emit('update:show', $event)">
    <van-picker
      v-model="draft"
      class="gtm-wheel"
      :columns="columns"
      :show-toolbar="false"
      :visible-option-num="5"
      :option-height="46"
    />
    <template #footer>
      <van-button block round type="primary" @click="handleConfirm">确定</van-button>
    </template>
  </gtm-sheet>
</template>
<script setup lang="ts">
/*
 * @Description: 单列滚轮选择弹窗：用于竞品上新「上市时间」等固定选项的选择（无自定义区间），滚轮样式见 mobile-global.less .gtm-wheel
 */
import { computed, ref, watch } from 'vue';
import GtmSheet from './gtm-sheet.vue';
interface IWheelOption {
  label: string; // 文案
  value: string; // 值
}
interface Props {
  show: boolean; // 是否显示
  title: string; // 标题
  options: IWheelOption[]; // 选项
  modelValue: string; // 当前值
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'confirm', value: string): void;
}>();
// 草稿（滚轮用数组）
const draft = ref<string[]>([]);
const columns = computed(() => props.options.map((item) => ({ text: item.label, value: item.value })));
watch(
  () => props.show,
  (show) => {
    if (show) {
      draft.value = [props.modelValue];
    }
  },
);
/**
 * 确认
 */
function handleConfirm(): void {
  emit('confirm', draft.value[0] ?? props.modelValue);
  emit('update:show', false);
}
</script>
