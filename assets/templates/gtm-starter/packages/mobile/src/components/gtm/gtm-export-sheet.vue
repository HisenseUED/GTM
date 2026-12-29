<template>
  <gtm-sheet :show="show" title="导出报告" @update:show="emit('update:show', $event)">
    <div :class="$style.content">
      <!-- 导出格式 -->
      <div :class="$style.field">
        <span :class="$style.label">导出格式</span>
        <div :class="$style.formats" role="radiogroup" aria-label="导出格式">
          <button
            v-for="item in formats"
            :key="item.value"
            type="button"
            role="radio"
            :aria-checked="form.format === item.value"
            :class="[$style.format, form.format === item.value && $style.formatActive]"
            @click="form.format = item.value"
          >
            <i :class="[$style.dot, form.format === item.value && $style.dotActive]" />
            <span :class="$style.formatName">{{ item.label }}</span>
            <span :class="$style.formatDesc">{{ item.desc }}</span>
          </button>
        </div>
      </div>
      <!-- 文件名 -->
      <div :class="$style.field">
        <span :class="$style.label">文件名</span>
        <input v-model="form.fileName" :class="$style.input" maxlength="50" placeholder="请输入文件名" />
      </div>
    </div>
    <template #footer>
      <button type="button" :class="[$style.btn, $style.cancel]" @click="emit('update:show', false)">取消</button>
      <button
        type="button"
        :class="[$style.btn, $style.primary, disabled && $style.disabled]"
        :disabled="disabled"
        @click="handleExport"
      >
        {{ submitting ? '生成中…' : '生成并下载' }}
      </button>
    </template>
  </gtm-sheet>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端导出报告底部弹窗（PRD V1.1）：选择格式（PDF / Word）与报告名后生成并下载；
 *   报告名默认「GTM模块名_YYMMDD」，提交后提示「已提交，生成中」，60s 超时提示导出失败
 */
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import { EXPORT_EXT, exportReportApi } from '@chatbi/shared/api/gtm';
import { EXPORT_FORMAT_OPTIONS, EXPORT_SCOPE_OPTIONS, EXPORT_TIMEOUT, GTM_TIPS, REPORT_FORMATS } from '@chatbi/shared/constants/gtm';
import { buildReportFileName, downloadBlob, withTimeout } from '@chatbi/shared/utils/gtm-download';
import type { IExportForm } from '@chatbi/shared/types/gtm';
import GtmSheet from './gtm-sheet.vue';
interface Props {
  show: boolean; // 是否显示
  moduleName: string; // 模块名称（用于默认文件名）
  moduleKey: string; // 模块标识
  filter: Record<string, unknown>; // 当前已提交筛选
}
const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
}>();
const formats = EXPORT_FORMAT_OPTIONS.filter((item) => REPORT_FORMATS.includes(item.value));
const form = ref<IExportForm>({ format: 'pdf', scopes: [], fileName: '' });
const submitting = ref(false);
const disabled = computed(() => submitting.value || !form.value.fileName.trim());
watch(
  () => props.show,
  (show) => {
    if (show) {
      form.value = {
        format: 'pdf',
        scopes: EXPORT_SCOPE_OPTIONS.map((item) => item.value) as IExportForm['scopes'],
        fileName: buildReportFileName(props.moduleName),
      };
    }
  },
);
/**
 * 生成并下载
 * @returns {Promise<void>} 完成
 */
async function handleExport(): Promise<void> {
  submitting.value = true;
  showToast('已提交，生成中');
  try {
    // 超过 60s 未完成按失败处理
    const blob = await withTimeout(exportReportApi(props.moduleKey, form.value, props.filter), EXPORT_TIMEOUT);
    downloadBlob(blob, `${form.value.fileName.trim()}.${EXPORT_EXT[form.value.format]}`);
    showToast('导出成功');
    emit('update:show', false);
  } catch (error) {
    showToast(GTM_TIPS.exportFailed);
  } finally {
    submitting.value = false;
  }
}
</script>
<style module lang="less">
.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-bottom: 8px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  // Vant 复选框文字：统一 14px，避免继承 rem 放大
  :global(.van-checkbox__label) {
    margin-left: 6px;
    font-size: @gtm-font-14;
    line-height: 20px;
    color: @gtm-text-1;
  }
  :global(.van-checkbox) {
    margin-bottom: 8px;
  }
}
.label {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}
.formats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.format {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 8px 12px;
  text-align: left;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
}
.formatActive {
  background: #f0fbfa;
  border-color: @gtm-primary-5;
}
.dot {
  display: none;
}
.formatName {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}
.formatDesc {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.input {
  box-sizing: border-box;
  width: 100%;
  height: 40px;
  padding: 0 12px;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-8;
  outline: none;
}
.btn {
  flex: 1;
  height: 44px;
  font-size: @gtm-font-16;
  font-weight: 500;
  border: 0;
  border-radius: 22px;
}
.cancel {
  color: @gtm-text-1;
  background: @gtm-fill-2;
}
.primary {
  color: @gtm-white;
  background: @gtm-primary-5;
}
.disabled {
  opacity: 0.4;
}
</style>
