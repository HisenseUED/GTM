<template>
  <gtm-modal divided :show="show" title="价格异常处理" size="sm" @update:show="emit('update:show', $event)" @closed="resetForm">
    <n-form ref="formRef" :model="form" :rules="rules" label-placement="top" require-mark-placement="left">
      <n-form-item label="处理联系人" path="contact">
        <n-select
          v-model:value="form.contact"
          :options="contacts"
          :loading="contactLoading"
          filterable
          placeholder="请选择"
        />
      </n-form-item>
      <n-form-item label="处理意见" path="opinion">
        <n-input
          v-model:value="form.opinion"
          type="textarea"
          :maxlength="PROCESS_OPINION_MAX"
          show-count
          :autosize="{ minRows: 3, maxRows: 6 }"
          placeholder="请输入"
        />
      </n-form-item>
      <n-form-item label="跟进截止时间" path="deadline">
        <n-date-picker
          v-model:value="form.deadline"
          type="date"
          clearable
          :is-date-disabled="isPastDate"
          :class="$style.full"
          placeholder="请选择日期"
        />
      </n-form-item>
    </n-form>

    <template #footer>
      <n-button @click="emit('update:show', false)">取消</n-button>
      <n-button type="primary" :loading="submitting" :disabled="submitting" @click="handleSubmit">
        生成跟进任务
      </n-button>
    </template>
  </gtm-modal>
</template>

<script setup lang="ts">
/*
 * @Description: 价格异常处理弹窗：填写联系人/处理意见/截止时间，提交后生成整改任务（状态 → 处理中）
 */
import { ref, watch } from 'vue';
import dayjs from 'dayjs';
import { NButton, NDatePicker, NForm, NFormItem, NInput, NSelect, useMessage } from 'naive-ui';
import type { FormInst, FormRules } from 'naive-ui';
import { getContactOptionsApi, processInspectionApi } from '@chatbi/shared/api/gtm';
import { PROCESS_OPINION_MAX } from '@chatbi/shared/constants/gtm';
import type { IOption, IProcessForm } from '@chatbi/shared/types/gtm';
import GtmModal from './gtm-modal.vue';

interface Props {
  show: boolean; // 是否显示
  recordId: string; // 巡检记录 ID
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'success'): void;
}>();

// 表单校验规则
const rules: FormRules = {
  contact: { required: true, message: '请选择处理联系人', trigger: ['change', 'blur'] },
  opinion: { required: true, message: '请输入处理意见', trigger: ['input', 'blur'] },
};

const message = useMessage();
// 表单实例
const formRef = ref<FormInst | null>(null);
// 表单
const form = ref<IProcessForm>({ contact: null, opinion: '', deadline: null });
// 联系人选项
const contacts = ref<IOption[]>([]);
// 联系人加载
const contactLoading = ref(false);
// 提交中
const submitting = ref(false);

watch(
  () => props.show,
  (show) => {
    if (show && !contacts.value.length) {
      loadContacts();
    }
  },
);

/**
 * 加载联系人
 * @returns {Promise<void>} 完成
 */
async function loadContacts(): Promise<void> {
  contactLoading.value = true;
  try {
    contacts.value = await getContactOptionsApi();
  } finally {
    contactLoading.value = false;
  }
}

/**
 * 禁用过去日期
 * @param {number} ts 时间戳
 * @returns {boolean} 是否禁用
 */
function isPastDate(ts: number): boolean {
  return ts < dayjs().startOf('day').valueOf();
}

/**
 * 重置表单
 */
function resetForm(): void {
  form.value = { contact: null, opinion: '', deadline: null };
}

/**
 * 提交处理
 * @returns {Promise<void>} 完成
 */
async function handleSubmit(): Promise<void> {
  try {
    await formRef.value?.validate();
  } catch (error) {
    return;
  }
  submitting.value = true;
  try {
    await processInspectionApi(props.recordId, form.value);
    message.success('已生成跟进任务');
    emit('success');
    emit('update:show', false);
  } catch (error) {
    message.error('提交失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
}
</script>

<style module lang="less">
.full {
  width: 100%;
}
</style>
