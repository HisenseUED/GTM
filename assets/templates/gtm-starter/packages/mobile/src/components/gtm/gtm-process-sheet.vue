<template>
  <!-- 价格异常处理（Figma 价格异常处理页）：处理联系人 / 处理意见 / 跟进截止时间 -->
  <gtm-page-popup :show="show" title="价格异常处理" @update:show="emit('update:show', $event)">
    <div :class="$style.card">
      <!-- 处理联系人 -->
      <button type="button" :class="$style.row" @click="contactVisible = true">
        <span :class="$style.label"><i :class="$style.required">*</i>处理联系人</span>
        <span :class="[$style.value, !contactLabel && $style.placeholder]">{{ contactLabel || '请选择' }}</span>
        <van-icon name="arrow" size="16" :class="$style.arrow" />
      </button>
      <!-- 处理意见 -->
      <div :class="$style.block">
        <span :class="$style.label"><i :class="$style.required">*</i>处理意见</span>
        <div :class="$style.textareaWrap">
          <textarea
            v-model="form.opinion"
            :class="$style.textarea"
            :maxlength="OPINION_MAX_LENGTH"
            rows="3"
            placeholder="请输入处理意见"
          />
          <span :class="$style.count">{{ form.opinion.length }}/{{ OPINION_MAX_LENGTH }}</span>
        </div>
      </div>
      <!-- 跟进截止时间 -->
      <button type="button" :class="$style.row" @click="openDate">
        <span :class="$style.label"><i :class="$style.required">*</i>跟进截止时间</span>
        <span :class="[$style.value, !deadlineText && $style.placeholder]">{{ deadlineText || '请选择' }}</span>
        <van-icon name="arrow" size="16" :class="$style.arrow" />
      </button>
    </div>
    <template #footer>
      <van-button block round type="primary" :loading="submitting" :disabled="submitting" @click="handleSubmit">
        生成跟进任务
      </van-button>
    </template>
  </gtm-page-popup>

  <!-- 选择处理联系人 -->
  <gtm-contact-picker v-model:show="contactVisible" :contacts="contacts" @select="selectContact" />

  <!-- 跟进截止时间（Figma 底部弹窗_时间选择：年月日时分滚轮 + 确定） -->
  <gtm-sheet v-model:show="dateVisible" title="跟进截止时间">
    <gtm-datetime-wheel
      v-model="deadlineValue"
      precision="minute"
      :min-date="deadlineMin"
      :max-date="deadlineMax"
    />
    <template #footer>
      <van-button block type="primary" @click="handleDateConfirm"> 确定 </van-button>
    </template>
  </gtm-sheet>
</template>

<script setup lang="ts">
/*
 * @Description: 价格异常处理整页：联系人（独立搜索页）/ 处理意见 / 跟进截止时间，提交生成跟进任务（状态 → 处理中）
 */
import { computed, ref, watch } from 'vue';
import dayjs from 'dayjs';
import { showToast } from 'vant';
import { getContactOptionsApi, processInspectionApi } from '@chatbi/shared/api/gtm';
import type { IOption, IProcessForm } from '@chatbi/shared/types/gtm';
import GtmContactPicker from './gtm-contact-picker.vue';
import GtmDatetimeWheel from './gtm-datetime-wheel.vue';
import GtmPagePopup from './gtm-page-popup.vue';
import GtmSheet from './gtm-sheet.vue';

interface Props {
  show: boolean; // 是否显示
  recordId: string; // 巡检记录 ID
}

// 处理意见最大字数
const OPINION_MAX_LENGTH = 100;

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'success'): void;
}>();

// 表单
const form = ref<IProcessForm>({ contact: null, opinion: '', deadline: null });
// 联系人
const contacts = ref<IOption[]>([]);
// 联系人选择页
const contactVisible = ref(false);
// 截止时间可选范围：当前分钟起 3 年内
const deadlineMin = dayjs().startOf('minute').toDate();
const deadlineMax = dayjs().add(3, 'year').endOf('year').toDate();
// 日期弹窗 / 滚轮值
const dateVisible = ref(false);
const deadlineValue = ref(deadlineMin.getTime());
// 提交中
const submitting = ref(false);

// 已选联系人名称
const contactLabel = computed(() => contacts.value.find((item) => item.value === form.value.contact)?.label || '');
// 截止时间文案
const deadlineText = computed(() => (form.value.deadline ? dayjs(form.value.deadline).format('YYYY-MM-DD HH:mm') : ''));

watch(
  () => props.show,
  async (show) => {
    if (!show) {
      return;
    }
    form.value = { contact: null, opinion: '', deadline: null };
    if (!contacts.value.length) {
      contacts.value = await getContactOptionsApi();
    }
  },
);

/**
 * 选择联系人并返回表单页
 * @param {string} value 联系人
 */
function selectContact(value: string): void {
  form.value.contact = value;
  contactVisible.value = false;
}

/**
 * 打开截止时间选择：滚轮定位到已选值（无则当前时间）
 */
function openDate(): void {
  deadlineValue.value = Math.max(form.value.deadline || 0, deadlineMin.getTime());
  dateVisible.value = true;
}

/**
 * 确认截止时间
 */
function handleDateConfirm(): void {
  form.value.deadline = deadlineValue.value;
  dateVisible.value = false;
}

/**
 * 校验必填项
 * @returns {boolean} 是否通过
 */
function validate(): boolean {
  if (!form.value.contact) {
    showToast('请选择处理联系人');
    return false;
  }
  if (!form.value.opinion.trim()) {
    showToast('请输入处理意见');
    return false;
  }
  if (!form.value.deadline) {
    showToast('请选择跟进截止时间');
    return false;
  }
  return true;
}

/**
 * 提交处理
 * @returns {Promise<void>} 完成
 */
async function handleSubmit(): Promise<void> {
  if (!validate()) {
    return;
  }
  submitting.value = true;
  try {
    await processInspectionApi(props.recordId, form.value);
    showToast('已生成跟进任务');
    emit('success');
    emit('update:show', false);
  } catch (error) {
    showToast('提交失败，请稍后重试');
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

  & + & {
    border-top: 1px solid @gtm-fill-2;
  }
}

// 输入块：上下分割线
.block {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 0;
  border-top: 1px solid @gtm-fill-2;
  border-bottom: 1px solid @gtm-fill-2;
}

// 标签：14px 中粗 / #1D2129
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

// 处理意见：灰底圆角输入区，右下角字数
.textareaWrap {
  position: relative;
  background: @gtm-fill-1;
  border-radius: @gtm-radius-8;
}

.textarea {
  display: block;
  box-sizing: border-box;
  width: 100%;
  min-height: 96px;
  padding: 12px 12px 28px;
  font-size: @gtm-font-14;
  line-height: 22px;
  color: @gtm-text-1;
  resize: none;
  background: transparent;
  border: none;
  outline: none;

  &::placeholder {
    color: @gtm-text-3;
  }
}

.count {
  position: absolute;
  right: 12px;
  bottom: 8px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}
</style>
