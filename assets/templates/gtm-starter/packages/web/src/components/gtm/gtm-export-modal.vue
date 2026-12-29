<template>
  <gtm-modal divided :show="show" title="导出报告" @update:show="emit('update:show', $event)">
    <div :class="$style.content">
      <!-- 导出格式 -->
      <div :class="$style.field">
        <span :class="$style.label">导出格式</span>
        <div role="radiogroup" aria-label="导出格式" :class="$style.formats">
          <button
            v-for="item in formats"
            :key="item.value"
            type="button"
            role="radio"
            :aria-checked="form.format === item.value"
            :class="[$style.format, form.format === item.value && $style.formatActive]"
            @click="form.format = item.value"
          >
            <n-radio :checked="form.format === item.value" :class="$style.radio" tabindex="-1">
              {{ item.label }}
            </n-radio>
            <span :class="$style.formatDesc">{{ item.desc }}</span>
          </button>
        </div>
      </div>

      <!-- 文件名 -->
      <div :class="$style.field">
        <span :class="$style.label">文件名</span>
        <n-input v-model:value="form.fileName" :maxlength="50" placeholder="请输入文件名" />
      </div>
    </div>

    <template #footer>
      <n-button @click="emit('update:show', false)">取消</n-button>
      <n-button
        type="primary"
        :loading="submitting"
        :disabled="submitting || !form.fileName.trim()"
        @click="handleExport"
      >
        生成并下载
      </n-button>
    </template>
  </gtm-modal>
</template>

<script setup lang="ts">
/*
 * @Description: 导出报告弹窗（PRD V1.1）：选择格式（PDF / Word）与报告名后按当前已提交筛选生成；
 *   报告名默认「GTM模块名_YYMMDD」，提交后提示「已提交，生成中」，完成后自动下载，60s 超时提示导出失败
 */
import { computed, ref, watch } from 'vue';
import { NButton, NInput, NRadio, useMessage } from 'naive-ui';
import { EXPORT_EXT, exportReportApi } from '@chatbi/shared/api/gtm';
import { EXPORT_FORMAT_OPTIONS, EXPORT_SCOPE_OPTIONS, EXPORT_TIMEOUT, GTM_TIPS, REPORT_FORMATS } from '@chatbi/shared/constants/gtm';
import { buildReportFileName, downloadBlob, withTimeout } from '@chatbi/shared/utils/gtm-download';
import type { ExportFormat, IExportForm } from '@chatbi/shared/types/gtm';
import GtmModal from './gtm-modal.vue';

interface Props {
  show: boolean; // 是否显示
  moduleName: string; // 模块名称（用于默认文件名）
  moduleKey: string; // 模块标识
  filter: Record<string, unknown>; // 当前已提交筛选
  allowedFormats?: ExportFormat[]; // 可选格式
}

const props = withDefaults(defineProps<Props>(), { allowedFormats: () => [...REPORT_FORMATS] });
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
}>();

const message = useMessage();
// 导出表单
const form = ref<IExportForm>({ format: 'pdf', scopes: [], fileName: '' });
// 提交中
const submitting = ref(false);

// 可选格式
const formats = computed(() => EXPORT_FORMAT_OPTIONS.filter((item) => props.allowedFormats.includes(item.value)));

watch(
  () => props.show,
  (show) => {
    if (show) {
      form.value = {
        format: formats.value[0]?.value || 'pdf',
        scopes: EXPORT_SCOPE_OPTIONS.map((item) => item.value),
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
  message.info('已提交，生成中');
  try {
    // 超过 60s 未完成按失败处理
    const blob = await withTimeout(exportReportApi(props.moduleKey, form.value, props.filter), EXPORT_TIMEOUT);
    downloadBlob(blob, `${form.value.fileName.trim()}.${EXPORT_EXT[form.value.format]}`);
    message.success('导出成功');
    emit('update:show', false);
  } catch (error) {
    message.error(GTM_TIPS.exportFailed);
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
}

.field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.label {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}

.formats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.format {
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 12px 16px;
  text-align: left;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: @gtm-radius-12;
  cursor: pointer;

  &:hover {
    border-color: @gtm-primary;
  }
}

.formatActive {
  background: @gtm-primary-bg-5;
  border-color: @gtm-primary;
}

.radio {
  font-weight: 600;
  pointer-events: none;
}

.formatDesc {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
</style>
