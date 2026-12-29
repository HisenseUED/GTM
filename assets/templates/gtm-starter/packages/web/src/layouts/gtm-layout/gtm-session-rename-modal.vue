<template>
  <gtm-modal divided :show="show" title="重命名对话" size="sm" @update:show="emit('update:show', $event)">
    <n-input
      v-model:value="draft"
      :maxlength="SESSION_TITLE_MAX"
      show-count
      placeholder="请输入对话名称"
      aria-label="对话名称"
      @keyup.enter="handleSubmit"
    />
    <template #footer>
      <n-button @click="emit('update:show', false)">取消</n-button>
      <n-button type="primary" :loading="loading" :disabled="!canSubmit" @click="handleSubmit">确定</n-button>
    </template>
  </gtm-modal>
</template>
<script setup lang="ts">
/*
 * @Description: 重命名对话弹窗：标题 trim 后非空且 ≤ SESSION_TITLE_MAX 字符
 */
import { computed, ref, watch } from 'vue';
import { NButton, NInput } from 'naive-ui';
import { SESSION_TITLE_MAX } from '@chatbi/shared/constants/gtm';
import GtmModal from '@/components/gtm/gtm-modal.vue';
interface Props {
  show: boolean; // 是否显示
  title: string; // 当前标题
  loading: boolean; // 提交中
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'submit', title: string): void;
}>();
// 输入中的标题
const draft = ref('');
// 是否可提交
const canSubmit = computed(() => !!draft.value.trim());
// 打开时回填当前标题
watch(
  () => props.show,
  (show) => {
    if (show) {
      draft.value = props.title;
    }
  },
);
/**
 * 提交标题
 */
function handleSubmit(): void {
  if (!canSubmit.value || props.loading) {
    return;
  }
  emit('submit', draft.value.trim());
}
</script>
