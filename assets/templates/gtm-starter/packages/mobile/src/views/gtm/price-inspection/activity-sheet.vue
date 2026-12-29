<template>
  <!-- 新建活动整页：活动名称 / 品类 / 品类中类 / 型号 / 活动时间 -->
  <gtm-page-popup :show="show" title="新建活动" @update:show="emit('update:show', $event)">
    <div :class="$style.card">
      <!-- 活动名称 -->
      <div :class="$style.block">
        <span :class="$style.label"><i :class="$style.required">*</i>活动名称</span>
        <van-field
          v-model="form.name"
          :maxlength="NAME_MAX_LENGTH"
          show-word-limit
          placeholder="请输入活动名称"
          :class="$style.field"
        />
      </div>
      <!-- 品类 -->
      <button type="button" :class="$style.row" @click="openPicker('category')">
        <span :class="$style.label"><i :class="$style.required">*</i>品类</span>
        <span :class="[$style.value, !form.category && $style.placeholder]">{{ form.category || '请选择' }}</span>
        <van-icon name="arrow" size="16" :class="$style.arrow" />
      </button>
      <!-- 品类中类 -->
      <button type="button" :class="$style.row" @click="openPicker('midClass')">
        <span :class="$style.label"><i :class="$style.required">*</i>品类中类</span>
        <span :class="[$style.value, !form.midClass && $style.placeholder]">{{ form.midClass || '请选择' }}</span>
        <van-icon name="arrow" size="16" :class="$style.arrow" />
      </button>
      <!-- 型号 -->
      <button type="button" :class="$style.row" @click="openPicker('models')">
        <span :class="$style.label"><i :class="$style.required">*</i>型号</span>
        <span :class="[$style.value, !form.models.length && $style.placeholder]">{{ modelsText }}</span>
        <van-icon name="arrow" size="16" :class="$style.arrow" />
      </button>
      <!-- 活动时间 -->
      <button type="button" :class="$style.row" @click="rangeVisible = true">
        <span :class="$style.label"><i :class="$style.required">*</i>活动时间</span>
        <span :class="[$style.value, !rangeText && $style.placeholder]">{{ rangeText || '请选择' }}</span>
        <van-icon name="arrow" size="16" :class="$style.arrow" />
      </button>
    </div>
    <template #footer>
      <van-button block round type="primary" :loading="submitting" :disabled="submitting" @click="handleSubmit">
        创建
      </van-button>
    </template>
  </gtm-page-popup>
  <!-- 品类 / 品类中类 / 型号选择页 -->
  <gtm-model-picker
    v-model:show="pickerVisible"
    :title="pickerTitle"
    :placeholder="`请输入${pickerTitle.replace('选择', '')}`"
    :options="pickerOptions"
    :selected="pickerSelected"
    :multiple="pickerType === 'models'"
    :loading="pickerType === 'models' && modelLoading"
    @search="pickerKeyword = $event"
    @toggle="handleToggle"
  />
  <!-- 活动时间（可选未来日期） -->
  <gtm-period-sheet
    v-model:show="rangeVisible"
    title="活动时间"
    :model-value="rangePeriod"
    :quick="false"
    :range-min="rangeMin"
    :range-max="rangeMax"
    @confirm="handleRange"
  />
</template>
<script setup lang="ts">
/*
 * @Description: 移动端新建活动：与 Web 端新建活动弹窗字段、校验、错误提示一致，创建成功后回传新活动
 */
import { computed, ref, watch } from 'vue';
import dayjs from 'dayjs';
import { showToast } from 'vant';
import { createActivityApi, getActivityModelsApi } from '@chatbi/shared/api/gtm';
import { getHttpStatus } from '@chatbi/shared/api/gtm/request';
import type {
  IActivity,
  IActivityForm,
  ICategoryNode,
  IOption,
  IPeriodValue,
} from '@chatbi/shared/types/gtm';
import GtmModelPicker from '@/components/gtm/gtm-model-picker.vue';
import GtmPagePopup from '@/components/gtm/gtm-page-popup.vue';
import GtmPeriodSheet from '@/components/gtm/gtm-period-sheet.vue';

type PickerType = 'category' | 'midClass' | 'models';

interface Props {
  show: boolean; // 是否显示
  categoryTree: ICategoryNode[]; // 品类树（品类 → 品类中类）
}

// 活动名称最大长度
const NAME_MAX_LENGTH = 30;
// 活动时间最长跨度（含首尾，与后端一致）
const MAX_RANGE_DAYS = 366;
// 创建失败时按 HTTP 状态码给出的提示
const CREATE_ERROR_MESSAGES: Record<number, string> = {
  403: '您在该品类与品类中类下没有可见数据，无法创建活动',
  409: '该品类与品类中类下已有同名活动',
  503: '服务暂不可用，请稍后重试',
};
// 活动时间可选范围：近两年至未来三年
const rangeMin = dayjs().subtract(2, 'year').startOf('year').toDate();
const rangeMax = dayjs().add(3, 'year').endOf('year').toDate();

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'success', activity: IActivity): void;
}>();

// 表单
const form = ref<IActivityForm>(createEmptyForm());
// 型号候选
const modelOptions = ref<IOption[]>([]);
// 型号加载中
const modelLoading = ref(false);
// 提交中
const submitting = ref(false);
// 选择页：显隐 / 类型 / 搜索关键字
const pickerVisible = ref(false);
const pickerType = ref<PickerType>('category');
const pickerKeyword = ref('');
// 活动时间选择弹窗
const rangeVisible = ref(false);

// 品类选项
const categoryOptions = computed<IOption[]>(() =>
  props.categoryTree.map((item) => ({ label: item.label, value: item.value })),
);
// 品类中类选项（随品类联动）
const midClassOptions = computed<IOption[]>(() => {
  const node = props.categoryTree.find((item) => item.value === form.value.category);
  return (node?.children || []).map((name) => ({ label: name, value: name }));
});
// 选择页标题
const pickerTitle = computed(() => {
  const titles: Record<PickerType, string> = { category: '选择品类', midClass: '选择品类中类', models: '选择型号' };
  return titles[pickerType.value];
});
// 选择页选项（按关键字本地过滤）
const pickerOptions = computed<IOption[]>(() => {
  const source: Record<PickerType, IOption[]> = {
    category: categoryOptions.value,
    midClass: midClassOptions.value,
    models: modelOptions.value,
  };
  const keyword = pickerKeyword.value.trim().toLowerCase();
  return keyword ? source[pickerType.value].filter((item) => item.label.toLowerCase().includes(keyword)) : source[pickerType.value];
});
// 选择页已选值
const pickerSelected = computed<string[]>(() => {
  const selected: Record<PickerType, string[]> = {
    category: form.value.category ? [form.value.category] : [],
    midClass: form.value.midClass ? [form.value.midClass] : [],
    models: form.value.models,
  };
  return selected[pickerType.value];
});
// 型号展示文案
const modelsText = computed(() => (form.value.models.length ? form.value.models.join('、') : '请选择'));
// 活动时间展示文案
const rangeText = computed(() =>
  form.value.range ? form.value.range.map((ts) => dayjs(ts).format('YYYY-MM-DD')).join(' 至 ') : '',
);
// 活动时间对应的周期值（用于选择弹窗回显）
const rangePeriod = computed<IPeriodValue>(() => ({ type: 'custom', range: form.value.range }));

// 每次打开重置表单
watch(
  () => props.show,
  (show) => {
    if (show) {
      form.value = createEmptyForm();
      modelOptions.value = [];
    }
  },
);
// 品类变化：清空中类与已选型号
watch(
  () => form.value.category,
  () => {
    form.value.midClass = '';
    form.value.models = [];
  },
);
// 品类 / 中类确定后加载型号候选
watch(
  () => [form.value.category, form.value.midClass] as const,
  async ([category, midClass]) => {
    modelOptions.value = [];
    form.value.models = [];
    if (!category || !midClass) {
      return;
    }
    modelLoading.value = true;
    try {
      const models = await getActivityModelsApi({ productGroup: category, midClass });
      modelOptions.value = models.map((model) => ({ label: model, value: model }));
    } catch (error) {
      showToast('型号加载失败，请稍后重试');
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
  return { name: '', category: '', midClass: '', models: [], range: null };
}

/**
 * 打开选择页：中类、型号依赖上一级，未选时提示
 * @param {PickerType} type 选择类型
 */
function openPicker(type: PickerType): void {
  if (type === 'midClass' && !form.value.category) {
    showToast('请先选择品类');
    return;
  }
  if (type === 'models' && !form.value.midClass) {
    showToast('请先选择品类中类');
    return;
  }
  pickerType.value = type;
  pickerKeyword.value = '';
  pickerVisible.value = true;
}

/**
 * 选择页切换选项
 * @param {string} value 选项值
 */
function handleToggle(value: string): void {
  if (pickerType.value === 'category') {
    form.value.category = value;
  } else if (pickerType.value === 'midClass') {
    form.value.midClass = value;
  } else {
    const list = form.value.models;
    form.value.models = list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }
}

/**
 * 确认活动时间
 * @param {IPeriodValue} period 周期
 */
function handleRange(period: IPeriodValue): void {
  form.value.range = period.range;
}

/**
 * 校验必填项
 * @returns {boolean} 是否通过
 */
function validate(): boolean {
  const { name, category, midClass, models, range } = form.value;
  if (!name.trim()) {
    showToast('请输入活动名称');
    return false;
  }
  if (!category) {
    showToast('请选择品类');
    return false;
  }
  if (!midClass) {
    showToast('请选择品类中类');
    return false;
  }
  if (!models.length) {
    showToast('请至少选择一个型号');
    return false;
  }
  if (!range) {
    showToast('请选择活动时间');
    return false;
  }
  if (dayjs(range[1]).diff(dayjs(range[0]), 'day') + 1 > MAX_RANGE_DAYS) {
    showToast(`活动时间最长跨度为 ${MAX_RANGE_DAYS} 天`);
    return false;
  }
  return true;
}

/**
 * 提交创建
 * @returns {Promise<void>} 完成
 */
async function handleSubmit(): Promise<void> {
  if (!validate()) {
    return;
  }
  submitting.value = true;
  try {
    const activity = await createActivityApi({ ...form.value });
    showToast('活动创建成功');
    emit('success', activity);
    emit('update:show', false);
  } catch (error) {
    const status = getHttpStatus(error);
    showToast((status && CREATE_ERROR_MESSAGES[status]) || '创建失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
}
</script>
<style module lang="less">
// 表单卡片：白底圆角 12 / 外边距 12 / 内边距 0 12
.card {
  margin: 12px;
  padding: 0 12px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
// 选择行：高 46 / 左标签 + 右值 + 箭头 / 行间分割线
.row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 46px;
  padding: 0;
  font-size: @gtm-font-14;
  text-align: left;
  background: transparent;
  border: none;
  border-top: 1px solid @gtm-fill-2;
}
// 输入块：标签在上，输入在下
.block {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 0 4px;
}
.field {
  padding: 4px 0;
}
.label {
  flex-shrink: 0;
  font-size: @gtm-font-14;
  font-weight: 500;
  line-height: 22px;
  color: @gtm-text-1;
}
// 必填星号
.required {
  margin-right: 2px;
  font-style: normal;
  color: @gtm-danger;
}
// 值：右对齐，过长省略
.value {
  .text-ellipsis();
  flex: 1;
  text-align: right;
  color: @gtm-text-1;
}
.placeholder {
  color: @gtm-text-3;
}
.arrow {
  flex-shrink: 0;
  color: @gtm-text-3;
}
</style>
