<template>
  <gtm-modal divided :show="show" title="新建活动" size="sm" @update:show="emit('update:show', $event)" @closed="resetForm">
    <n-form ref="formRef" :model="form" :rules="rules" label-placement="top" require-mark-placement="left">
      <n-form-item label="活动名称" path="name">
        <n-input v-model:value="form.name" :maxlength="30" show-count placeholder="请输入活动名称" />
      </n-form-item>
      <n-form-item label="品类" path="category">
        <n-select v-model:value="form.category" :options="categoryOptions" placeholder="请选择品类" />
      </n-form-item>
      <n-form-item label="品类中类" path="midClass">
        <n-select v-model:value="form.midClass" :options="midClassOptions" placeholder="请选择品类中类" />
      </n-form-item>
      <n-form-item label="型号" path="models">
        <n-select
          v-model:value="form.models"
          :options="modelOptions"
          :loading="modelLoading"
          multiple
          filterable
          max-tag-count="responsive"
          placeholder="请选择型号"
        />
      </n-form-item>
      <n-form-item label="活动时间" path="range">
        <n-date-picker v-model:value="form.range" type="daterange" clearable :class="$style.full" />
      </n-form-item>
    </n-form>

    <template #footer>
      <n-button @click="emit('update:show', false)">取消</n-button>
      <n-button type="primary" :loading="submitting" :disabled="submitting" @click="handleSubmit"> 创建 </n-button>
    </template>
  </gtm-modal>
</template>

<script setup lang="ts">
/*
 * @Description: 新建活动弹窗：活动名称/品类/型号/活动时间，创建成功后筛选区增加该活动
 */
import { computed, ref, watch } from 'vue';
import { NButton, NDatePicker, NForm, NFormItem, NInput, NSelect, useMessage } from 'naive-ui';
import type { FormInst, FormItemRule, FormRules } from 'naive-ui';
import { createActivityApi, getActivityModelsApi } from '@chatbi/shared/api/gtm';
import { getHttpStatus } from '@chatbi/shared/api/gtm/request';
import { MAX_CUSTOM_RANGE_DAYS } from '@chatbi/shared/constants/gtm';
import type { IActivity, IActivityForm, ICategoryNode, IOption } from '@chatbi/shared/types/gtm';
import GtmModal from '@/components/gtm/gtm-modal.vue';

interface Props {
  show: boolean; // 是否显示
  categoryTree: ICategoryNode[]; // 品类树（品类 → 品类中类，来自后端）
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'success', activity: IActivity): void;
}>();

// 创建失败时按 HTTP 状态码给出的提示（后端失败 message 统一为「服务器异常」）
const CREATE_ERROR_MESSAGES: Record<number, string> = {
  403: '您在该品类与品类中类下没有可见数据，无法创建活动',
  409: '该品类与品类中类下已有同名活动',
  503: '服务暂不可用，请稍后重试',
};

// 校验规则
const rules: FormRules = {
  name: { required: true, whitespace: true, message: '请输入活动名称', trigger: ['input', 'blur'] },
  category: { required: true, message: '请选择品类', trigger: 'change' },
  midClass: { required: true, message: '请选择品类中类', trigger: 'change' },
  models: { type: 'array', required: true, min: 1, message: '请至少选择一个型号', trigger: 'change' },
  range: {
    required: true,
    trigger: 'change',
    validator: (_rule: FormItemRule, value: [number, number] | null) => {
      if (!value) {
        return new Error('请选择活动时间');
      }
      // 含首尾跨度不超过 366 天（与后端一致）
      return Math.floor((value[1] - value[0]) / 86400000) + 1 > MAX_CUSTOM_RANGE_DAYS
        ? new Error(`活动时间最长跨度为 ${MAX_CUSTOM_RANGE_DAYS} 天`)
        : true;
    },
  },
};

const message = useMessage();
// 表单实例
const formRef = ref<FormInst | null>(null);
// 表单
const form = ref<IActivityForm>(createEmptyForm());
// 型号选项
const modelOptions = ref<IOption[]>([]);
// 型号加载
const modelLoading = ref(false);
// 提交中
const submitting = ref(false);
// 品类选项
const categoryOptions = computed<IOption[]>(() =>
  props.categoryTree.map((item) => ({ label: item.label, value: item.value })),
);
// 品类中类选项（随品类联动）
const midClassOptions = computed<IOption[]>(() => {
  const node = props.categoryTree.find((item) => item.value === form.value.category);
  return (node?.children || []).map((name) => ({ label: name, value: name }));
});

// 品类变化：清空中类与已选型号
watch(
  () => form.value.category,
  () => {
    form.value.midClass = '';
    form.value.models = [];
  },
);

// 品类 / 中类确定后加载型号候选，并清空已选型号
watch(
  () => [props.show, form.value.category, form.value.midClass] as const,
  async ([show, category, midClass]) => {
    modelOptions.value = [];
    if (!show || !category || !midClass) {
      return;
    }
    modelLoading.value = true;
    try {
      const models = await getActivityModelsApi({ productGroup: category, midClass });
      modelOptions.value = models.map((model) => ({ label: model, value: model }));
    } catch (error) {
      message.error('型号加载失败，请稍后重试');
    } finally {
      modelLoading.value = false;
    }
  },
);

/**
 * 创建空表单
 * @returns {IActivityForm} 表单
 */
function createEmptyForm(): IActivityForm {
  return {
    name: '',
    category: '',
    midClass: '',
    models: [],
    range: null,
  };
}

/**
 * 重置表单
 */
function resetForm(): void {
  form.value = createEmptyForm();
}

/**
 * 提交创建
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
    const activity = await createActivityApi({ ...form.value });
    message.success('活动创建成功');
    emit('success', activity);
    emit('update:show', false);
  } catch (error) {
    const status = getHttpStatus(error);
    message.error((status && CREATE_ERROR_MESSAGES[status]) || '创建失败，请稍后重试');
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
