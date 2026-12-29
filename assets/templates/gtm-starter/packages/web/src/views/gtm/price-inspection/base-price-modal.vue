<template>
  <gtm-modal divided :show="show" title="底价维护" size="lg" @update:show="emit('update:show', $event)">
    <div :class="$style.content">
      <!-- 上传区 -->
      <div :class="$style.upload">
        <input
          ref="fileRef"
          type="file"
          :accept="BASE_PRICE_LIMITS.accept"
          :class="$style.file"
          aria-label="选择底价文件"
          @change="handleFileChange"
        />
        <n-button type="primary" :loading="uploading" :disabled="uploading" @click="fileRef?.click()">
          <template #icon>
            <img :class="$style.btnIcon" :src="uploadIcon" alt="" aria-hidden="true" />
          </template>
          上传底价文件
        </n-button>
        <n-button @click="handleTemplate">
          <template #icon>
            <img :class="$style.btnIcon" :src="downloadIcon" alt="" aria-hidden="true" />
          </template>
          下载模板
        </n-button>
        <span :class="$style.tip">单次最多上传1个文件（.xlsx，≤10MB，≤5000行），上传后将生成新的底价版本</span>
      </div>

      <!-- 校验错误 -->
      <gtm-alert
        v-if="uploadErrors.length"
        type="error"
        title="底价文件校验未通过，未导入任何数据"
        closable
        @close="uploadErrors = []"
      >
        <ul :class="$style.errors">
          <li v-for="item in uploadErrors" :key="`${item.row}-${item.reason}`">
            第 {{ item.row }} 行：{{ item.reason }}
          </li>
        </ul>
      </gtm-alert>

      <!-- 历史版本 -->
      <span :class="$style.subTitle">底价历史版本</span>
      <gtm-state :loading="loading" :error="error" :empty="!versions.length" @retry="load">
        <n-data-table
          :columns="columns"
          :data="versions"
          :row-key="(row: IBasePriceVersion) => row.id"
          :max-height="360"
          size="small"
        />
      </gtm-state>
    </div>
  </gtm-modal>
</template>

<script setup lang="ts">
/*
 * @Description: 底价维护弹窗：上传底价文件（事务性校验）、下载模板、历史版本启用/禁用/下载/删除
 */
import { h, ref, useCssModule, watch } from 'vue';
import { NButton, NDataTable, useMessage } from 'naive-ui';
import type { ButtonProps, DataTableColumns } from 'naive-ui';
import { GTM_COLORS as C } from '@chatbi/shared/constants/gtm-tokens';
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import { useGtmDeleteConfirm } from '@/hooks/use-gtm-delete-confirm';
import downloadIcon from '@/assets/gtm/download.png';
import uploadIcon from '@/assets/gtm/upload.png';
import {
  deleteBasePriceApi,
  downloadBasePriceApi,
  getBasePriceVersionsApi,
  toggleBasePriceApi,
  uploadBasePriceApi,
} from '@chatbi/shared/api/gtm';
import { BASE_PRICE_LIMITS } from '@chatbi/shared/constants/gtm';
import { downloadBlob } from '@chatbi/shared/utils/gtm-download';
import { formatTime } from '@chatbi/shared/utils/gtm-format';
import type { IBasePriceError, IBasePriceVersion } from '@chatbi/shared/types/gtm';
import GtmModal from '@/components/gtm/gtm-modal.vue';
import GtmState from '@/components/gtm/gtm-state.vue';
import { downloadBasePriceTemplate, validateBasePriceFile } from './base-price-template';

interface Props {
  show: boolean; // 是否显示
}

// 删除按钮：正常 danger-6 #F53F3F，禁用 #C9CDD4（Figma，不叠加默认半透明）
const deleteConfirm = useGtmDeleteConfirm();
const DELETE_BTN_THEME: ButtonProps['themeOverrides'] = {
  textColorText: C.danger,
  textColorTextHover: C.dangerHover,
  textColorTextPressed: C.dangerPressed,
  textColorTextFocus: C.danger,
  textColorTextDisabled: C.border3,
  opacityDisabled: '1',
};

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'changed'): void;
}>();

const message = useMessage();
const style = useCssModule();
// 文件选择器
const fileRef = ref<HTMLInputElement | null>(null);
// 版本列表
const versions = ref<IBasePriceVersion[]>([]);
// 加载中
const loading = ref(false);
// 加载错误
const error = ref('');
// 上传中
const uploading = ref(false);
// 上传校验错误
const uploadErrors = ref<IBasePriceError[]>([]);

// 表格列
const columns: DataTableColumns<IBasePriceVersion> = [
  { title: '底价版本号', key: 'version', width: 120 },
  { title: '适用品类', key: 'category', width: 90 },
  { title: '适用品类细分', key: 'subCategory', width: 110 },
  { title: '生效日期', key: 'effectiveDate', width: 110 },
  {
    title: '状态',
    key: 'enabled',
    width: 90,
    // 状态标签（Figma）：启用绿色 / 禁用灰色
    render: (row) =>
      h('span', { class: [style.statusTag, row.enabled ? style.enabled : style.disabled] }, row.enabled ? '启用' : '禁用'),
  },
  { title: '上传人', key: 'uploader', width: 90 },
  { title: '上传时间', key: 'uploadTime', width: 150, render: (row) => formatTime(row.uploadTime) },
  {
    title: '操作',
    key: 'actions',
    width: 180,
    fixed: 'right',
    render: (row) =>
      h('div', { class: style.actions }, [
        h(NButton, { text: true, size: 'small', class: style.link, onClick: () => handleToggle(row) }, () =>
          row.enabled ? '禁用' : '启用',
        ),
        h(NButton, { text: true, size: 'small', class: style.link, onClick: () => handleDownload(row) }, () => '下载'),
        h(
          NButton,
          {
            text: true,
            size: 'small',
            disabled: row.enabled,
            themeOverrides: DELETE_BTN_THEME,
            onClick: () =>
              deleteConfirm.confirmDelete({
                content: `确定删除底价版本 ${row.version} 吗？删除后无法恢复。`,
                onConfirm: () => handleDelete(row),
              }),
          },
          () => '删除',
        ),
      ]),
  },
];

watch(
  () => props.show,
  (show) => {
    if (show) {
      uploadErrors.value = [];
      load();
    }
  },
);

/**
 * 加载版本
 * @returns {Promise<void>} 完成
 */
async function load(): Promise<void> {
  loading.value = true;
  error.value = '';
  try {
    versions.value = await getBasePriceVersionsApi();
  } catch (err) {
    error.value = '加载失败，请刷新后重试';
  } finally {
    loading.value = false;
  }
}

/**
 * 选择文件后上传
 * @param {Event} event change 事件
 * @returns {Promise<void>} 完成
 */
async function handleFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) {
    return;
  }
  const invalid = validateBasePriceFile(file);
  if (invalid) {
    message.error(invalid);
    return;
  }
  uploading.value = true;
  uploadErrors.value = [];
  try {
    const result = await uploadBasePriceApi(file);
    if (result.success) {
      message.success(`上传成功，已生成并启用版本 ${result.version?.version}`);
      emit('changed');
      await load();
    } else {
      uploadErrors.value = result.errors;
    }
  } catch (err) {
    message.error(err instanceof Error ? err.message : '上传失败，请稍后重试');
  } finally {
    uploading.value = false;
  }
}

/**
 * 下载模板
 * @returns {Promise<void>} 完成
 */
async function handleTemplate(): Promise<void> {
  try {
    await downloadBasePriceTemplate();
  } catch (err) {
    message.error('模板下载失败，请稍后重试');
  }
}

/**
 * 启用/禁用（至少保留一个启用版本）
 * @param {IBasePriceVersion} row 版本
 * @returns {Promise<void>} 完成
 */
async function handleToggle(row: IBasePriceVersion): Promise<void> {
  if (row.enabled && versions.value.filter((item) => item.enabled).length <= 1) {
    message.warning('请至少保留一个版本启用');
    return;
  }
  await toggleBasePriceApi(row.id, !row.enabled);
  message.success(row.enabled ? '已禁用' : '已启用');
  emit('changed');
  await load();
}

/**
 * 查看（下载）版本文件
 * @param {IBasePriceVersion} row 版本
 * @returns {Promise<void>} 完成
 */
async function handleDownload(row: IBasePriceVersion): Promise<void> {
  try {
    const blob = await downloadBasePriceApi(row.id);
    downloadBlob(blob, `${row.version}.csv`);
    message.success('已下载完成');
  } catch (err) {
    message.error('下载失败，请稍后重试');
  }
}

/**
 * 删除版本（已启用版本不可删除）
 * @param {IBasePriceVersion} row 版本
 * @returns {Promise<void>} 完成
 */
async function handleDelete(row: IBasePriceVersion): Promise<void> {
  if (row.enabled) {
    message.warning('已启用的版本不允许删除');
    return;
  }
  await deleteBasePriceApi(row.id);
  message.success('已删除');
  await load();
}
</script>

<style module lang="less">
// 上传 / 下载模板图标：42×42 的 3 倍图 → 14×14
.btnIcon {
  display: block;
  width: 14px;
  height: 14px;
}

.content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.upload {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.file {
  display: none;
}

.tip {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

.errors {
  margin: 0;
  padding-left: 16px;
}

.subTitle {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}

.actions {
  display: flex;
  gap: 12px;
}

.link {
  color: @gtm-primary;
}

// 状态标签（Figma tag 中号：内边距 2 8 / 12px 行高 20 / 圆角 4）
.statusTag {
  display: inline-flex;
  padding: 2px 8px;
  font-size: @gtm-font-12;
  line-height: 20px;
  white-space: nowrap;
  border-radius: @gtm-radius-4;
}

// 启用：绿色浅底 / 绿色字
.enabled {
  color: @gtm-success-text;
  background: @gtm-success-bg;
}

// 禁用：灰底 / 深色字
.disabled {
  color: @gtm-text-1;
  background: @gtm-fill-2;
}
</style>
