<template>
  <gtm-modal divided :show="show" title="反馈" @update:show="emit('update:show', $event)" @closed="resetForm">
    <div :class="$style.content">
      <p v-if="target" :class="$style.target" :title="target">反馈对象：{{ target }}</p>
      <div :class="$style.head">
        <span :class="$style.title">感谢您的反馈，我们会持续优化回答</span>
        <span :class="$style.sub">请选择问题分类，可多选</span>
      </div>
      <n-checkbox-group v-model:value="reasons">
        <n-space :size="[16, 8]">
          <n-checkbox v-for="reason in FEEDBACK_REASONS" :key="reason" :value="reason" :label="reason" />
        </n-space>
      </n-checkbox-group>
      <n-input
        v-model:value="remark"
        type="textarea"
        :maxlength="FEEDBACK_REMARK_MAX"
        show-count
        :autosize="{ minRows: 3, maxRows: 5 }"
        :class="$style.remark"
        :theme-overrides="REMARK_INPUT_THEME"
        placeholder="欢迎补充更多反馈内容（选填）"
      />
    </div>
    <template #footer>
      <n-button @click="emit('update:show', false)">取消</n-button>
      <n-button type="primary" :loading="submitting" :disabled="submitting || !reasons.length" @click="handleSubmit">
        提交
      </n-button>
    </template>
  </gtm-modal>
</template>

<script setup lang="ts">
/*
 * @Description: 无用反馈弹窗：选择原因（事实错误/没有帮助/答非所问/缺少证据/建议不可执行/其他）+ 补充说明
 */
import { ref } from 'vue';
import { NButton, NCheckbox, NCheckboxGroup, NInput, NSpace } from 'naive-ui';
import type { InputProps } from 'naive-ui';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import { FEEDBACK_REASONS, FEEDBACK_REMARK_MAX } from '@chatbi/shared/constants/gtm';
import GtmModal from '@/components/gtm/gtm-modal.vue';

interface Props {
  show: boolean; // 是否显示
  target?: string; // 反馈对象（表格局部反馈时展示）
  submit: (reasons: string[], remark: string) => Promise<void>; // 提交函数
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
}>();

// 补充说明输入框主题（Figma）：底色 #F7F8FA、无边框（含悬浮 / 聚焦）、圆角 12
const REMARK_INPUT_THEME: InputProps['themeOverrides'] = {
  color: C.fill1,
  colorFocus: C.fill1,
  border: 'none',
  borderHover: 'none',
  borderFocus: 'none',
  boxShadowFocus: 'none',
  borderRadius: '12px',
};

// 原因
const reasons = ref<string[]>([]);
// 补充说明
const remark = ref('');
// 提交中
const submitting = ref(false);

/**
 * 重置表单
 */
function resetForm(): void {
  reasons.value = [];
  remark.value = '';
}

/**
 * 提交反馈
 * @returns {Promise<void>} 完成
 */
async function handleSubmit(): Promise<void> {
  submitting.value = true;
  try {
    await props.submit(reasons.value, remark.value.trim());
    emit('update:show', false);
  } finally {
    submitting.value = false;
  }
}
</script>

<style module lang="less">
.target {
  margin: 0;
  padding: 8px 12px;
  overflow: hidden;
  font-size: @gtm-font-12;
  color: @gtm-text-2;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;
}
.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.head {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.title {
  font-size: @gtm-font-14;
  font-weight: 500;
  color: @gtm-text-1;
}

.sub {
  font-size: @gtm-font-14;
  color: @gtm-text-3;
}

// 补充说明输入框聚焦时不显示描边：global.less 用 `body .n-input` + !important 统一设置了聚焦阴影，
// theme-overrides 无法覆盖，这里用更高优先级的选择器取消
.remark:global(.n-input) {
  --n-box-shadow-focus: none !important;
}
</style>
