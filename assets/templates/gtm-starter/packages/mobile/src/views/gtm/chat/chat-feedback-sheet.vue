<template>
  <gtm-sheet :show="show" title="反馈" height="70vh" @update:show="handleShow">
    <div :class="$style.content">
      <div :class="$style.texts">
        <span :class="$style.title">感谢您的反馈，我们会持续优化回答</span>
        <span :class="$style.sub">请选择问题分类，可多选</span>
      </div>
      <div :class="$style.reasons">
        <button
          v-for="reason in FEEDBACK_REASONS"
          :key="reason"
          type="button"
          :class="[$style.reason, reasons.includes(reason) && $style.active]"
          :aria-pressed="reasons.includes(reason)"
          @click="toggle(reason)"
        >
          {{ reason }}
        </button>
      </div>
      <!-- 补充说明（Figma 编组）：#F7F8FA 圆角 12 / 内边距 12，右下角字数统计 #A9AEB8 -->
      <van-field
        v-model="remark"
        type="textarea"
        rows="3"
        :maxlength="FEEDBACK_REMARK_MAX"
        :border="false"
        show-word-limit
        placeholder="欢迎补充更多反馈内容（选填）"
        :class="$style.field"
      />
    </div>
    <template #footer>
      <van-button block type="primary" :loading="submitting" :disabled="!reasons.length" @click="handleSubmit">
        确定
      </van-button>
    </template>
  </gtm-sheet>
</template>

<script setup lang="ts">
/*
 * @Description: 移动端无用反馈底部弹窗：选择原因（可多选）+ 补充说明，提交防重复
 */
import { ref } from 'vue';
import { FEEDBACK_REASONS, FEEDBACK_REMARK_MAX } from '@chatbi/shared/constants/gtm';
import GtmSheet from '@/components/gtm/gtm-sheet.vue';

interface Props {
  show: boolean; // 是否显示
  submit: (reasons: string[], remark: string) => Promise<void>; // 提交函数
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
}>();

// 已选原因
const reasons = ref<string[]>([]);
// 补充说明
const remark = ref('');
// 提交中
const submitting = ref(false);

/**
 * 切换原因
 * @param {string} reason 原因
 */
function toggle(reason: string): void {
  reasons.value = reasons.value.includes(reason)
    ? reasons.value.filter((item) => item !== reason)
    : [...reasons.value, reason];
}

/**
 * 显隐变化：关闭时清空表单
 * @param {boolean} value 是否显示
 */
function handleShow(value: boolean): void {
  if (!value) {
    reasons.value = [];
    remark.value = '';
  }
  emit('update:show', value);
}

/**
 * 提交反馈
 * @returns {Promise<void>} 完成
 */
async function handleSubmit(): Promise<void> {
  submitting.value = true;
  try {
    await props.submit(reasons.value, remark.value.trim());
    handleShow(false);
  } finally {
    submitting.value = false;
  }
}
</script>

<style module lang="less">// 内容区（Figma 77:33221）：文案 / 标签 / 补充说明之间间距 12
.content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

// 标题与副标题：间距 8
.texts {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

// 标题：14px / 行高 20 / 500 / #1D2129
.title {
  font-size: @gtm-font-14;
  font-weight: 500;
  line-height: 20px;
  color: @gtm-text-1;
}

// 副标题：14px / 行高 20 / #86909C
.sub {
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-text-3;
}

// 标签（Figma button-screen）：每行 3 个等宽 / 间距 8
.reasons {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}

// 标签：圆角 16 / 内边距 7 12 / 12px 行高 18 / 未选 #F2F3F5
.reason {
  padding: 7px 12px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-1;
  background: @gtm-fill-2;
  border: 0.5px solid transparent;
  border-radius: 16px;
}

// 选中：#ECF8F8 底 / 0.5px 主色描边 / 主色 500 字
.active {
  font-weight: 500;
  color: @gtm-primary;
  background: @gtm-primary-1;
  border-color: @gtm-primary;
}

// 补充说明：#F7F8FA / 圆角 12 / 内边距 12，字数统计 12px #A9AEB8
.field {
  padding: 12px;
  background: @gtm-fill-1;
  border-radius: 12px;

  --van-field-word-limit-color: @gtm-text-4;
  --van-field-word-limit-font-size: 12px;
  --van-field-word-limit-line-height: 18px;
  --van-field-input-text-color: @gtm-text-1;
}
</style>
