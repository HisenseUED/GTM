<template>
  <!-- 管理中心 · 文件库（移动端）：上传说明 / 搜索 + 类型筛选 / 文件卡片（预览、表结构、删除）/ 预览与表结构底部弹窗 -->
  <div :class="$style.page">
    <div :class="$style.scroll">
      <div :class="$style.body">
        <header :class="$style.head">
          <span :class="$style.count" aria-live="polite">共 {{ rows.length }} 个文件</span>
          <van-button type="primary" size="small" round icon="plus" @click="chooseFiles">上传表格</van-button>
          <input
            ref="inputRef"
            type="file"
            multiple
            :accept="FILE_ACCEPT.join(',')"
            :class="$style.hidden"
            @change="handlePick"
          />
        </header>
        <!-- 上传说明 -->
        <gtm-alert v-if="noticeVisible" type="info" closable @close="noticeVisible = false">
          <ul :class="$style.notice">
            <li><b>用途：</b>上传个人 Excel/CSV 后可在对话中选择文件进行数据分析；仅自己可见。</li>
            <li>
              <b>上传要求：</b>仅支持 .xlsx / .csv；单文件不超过 20MB，单次最多同时上传 {{ FILE_UPLOAD_MAX }} 个；每人最多保留
              {{ FILE_LIB_MAX }} 个最新文件（超出自动删除最旧）。
            </li>
            <li><b>数据格式：</b>Excel 仅使用第一个工作表；第一行为标准表头，第二行起为数据；不支持合并单元格与多级表头。</li>
          </ul>
        </gtm-alert>
        <!-- 搜索 + 类型筛选 -->
        <gtm-search-bar v-model="keyword" plain placeholder="搜索文件名" />
        <div :class="$style.types" role="radiogroup" aria-label="文件类型">
          <button
            v-for="item in TYPE_OPTIONS"
            :key="item.value"
            type="button"
            role="radio"
            :aria-checked="typeFilter === item.value"
            :class="[$style.type, typeFilter === item.value && $style.typeActive]"
            @click="typeFilter = item.value"
          >
            {{ item.label }}
          </button>
        </div>
        <!-- 文件列表 -->
        <ul v-if="rows.length" :class="$style.list">
          <li v-for="file in rows" :key="file.id" :class="$style.card">
            <div :class="$style.cardHead">
              <span :class="$style.fileIcon"><gtm-icon name="file-text" :size="20" /></span>
              <div :class="$style.cardInfo">
                <b :class="$style.name" :title="file.name">{{ file.name }}</b>
                <small :class="$style.sheet">{{ formatFileSize(file.size) }} · {{ formatFileTime(file.uploadedAt) }}</small>
              </div>
            </div>
            <div :class="$style.ops">
              <button type="button" :class="$style.link" @click="openPreview(file, 'data')">预览</button>
              <button type="button" :class="$style.link" @click="openPreview(file, 'schema')">表结构</button>
              <button type="button" :class="[$style.link, $style.danger]" @click="confirmRemove(file)">删除</button>
            </div>
          </li>
        </ul>
        <p v-else :class="$style.empty">未找到符合条件的文件</p>
      </div>
    </div>
    <!-- 预览 / 表结构 -->
    <gtm-sheet v-model:show="previewShow" :title="previewFile?.name || ''" height="80vh">
      <template v-if="previewFile">
        <p :class="$style.previewSub">
          首个工作表：{{ previewFile.sheet }} · {{ previewFile.rowCount }} 行 × {{ previewFile.columns.length }} 列
          <template v-if="previewMode === 'data'"> · 仅展示前 5 行</template>
        </p>
        <div :class="$style.tableWrap">
          <table v-if="previewMode === 'data'" :class="$style.table">
            <thead>
              <tr>
                <th v-for="col in previewFile.columns" :key="col">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in previewFile.rows" :key="index">
                <td v-for="(cell, cellIndex) in row" :key="cellIndex">{{ cell }}</td>
              </tr>
            </tbody>
          </table>
          <table v-else :class="$style.table">
            <thead>
              <tr>
                <th>列名</th>
                <th>类型</th>
                <th>样例值</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(col, index) in previewFile.columns" :key="col">
                <td>{{ col }}</td>
                <td>{{ inferColumnType(previewFile, index) }}</td>
                <td>{{ sampleOfColumn(previewFile, index) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </gtm-sheet>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 管理中心 · 文件库（移动端，对应 PC 管理中心）：上传 / 预览 / 表结构 / 删除个人 Excel、CSV，与对话框文件库共用同一份数据
 */
import { computed, ref } from 'vue';
import { showConfirmDialog, showToast } from 'vant';
import type { IGtmFile } from '@chatbi/shared/types/gtm-files';
import {
  FILE_ACCEPT,
  FILE_LIB_MAX,
  FILE_TIPS,
  FILE_UPLOAD_MAX,
  fileExtOf,
  formatFileSize,
  formatFileTime,
  inferColumnType,
  sampleOfColumn,
  useGtmFiles,
  validateFile,
} from '@chatbi/shared/utils/gtm-files';
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import GtmIcon from '@/components/gtm/gtm-icon.vue';
import GtmSearchBar from '@/components/gtm/gtm-search-bar.vue';
import GtmSheet from '@/components/gtm/gtm-sheet.vue';
defineOptions({ name: 'GtmAdminFiles' });
// 类型筛选项
const TYPE_OPTIONS = [
  { label: '全部类型', value: 'all' },
  { label: 'XLSX', value: 'XLSX' },
  { label: 'CSV', value: 'CSV' },
];
const { list: files, addFiles, removeFile } = useGtmFiles();
const inputRef = ref<HTMLInputElement | null>(null);
// 上传说明提示：可关闭，再次进入页面重新提示
const noticeVisible = ref(true);
const keyword = ref('');
const typeFilter = ref('all');
// 预览弹窗
const previewShow = ref(false);
const previewFile = ref<IGtmFile | null>(null);
const previewMode = ref<'data' | 'schema'>('data');
// 筛选后的文件
const rows = computed(() =>
  files.value.filter(
    (item) =>
      (typeFilter.value === 'all' || fileExtOf(item.name) === typeFilter.value) &&
      (!keyword.value.trim() || item.name.toLowerCase().includes(keyword.value.trim().toLowerCase())),
  ),
);
/**
 * 打开文件选择
 */
function chooseFiles(): void {
  inputRef.value?.click();
}
/**
 * 选择后校验并上传
 * @param {Event} event 变更事件
 * @returns {Promise<void>} 完成
 */
async function handlePick(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const picked = Array.from(input.files || []);
  input.value = '';
  if (picked.length > FILE_UPLOAD_MAX) {
    showToast(FILE_TIPS.count);
  }
  const valid: File[] = [];
  picked.slice(0, FILE_UPLOAD_MAX).forEach((file) => {
    const error = validateFile(file);
    if (error) {
      showToast(error);
    } else {
      valid.push(file);
    }
  });
  if (!valid.length) {
    return;
  }
  const overflow = files.value.length + valid.length > FILE_LIB_MAX;
  await addFiles(valid);
  showToast(overflow ? `上传成功，${FILE_TIPS.libFull}` : '上传成功');
}
/**
 * 打开预览 / 表结构
 * @param {IGtmFile} file 文件
 * @param {'data' | 'schema'} mode 模式
 */
function openPreview(file: IGtmFile, mode: 'data' | 'schema'): void {
  previewFile.value = file;
  previewMode.value = mode;
  previewShow.value = true;
}
/**
 * 二次确认后删除
 * @param {IGtmFile} file 文件
 * @returns {Promise<void>} 完成
 */
async function confirmRemove(file: IGtmFile): Promise<void> {
  try {
    await showConfirmDialog({ title: '删除文件', message: `确定删除「${file.name}」吗？删除后不可恢复。` });
  } catch (error) {
    // 用户取消
    return;
  }
  removeFile(file.id);
  showToast('已删除');
}
</script>
<style module lang="less">
.page {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.scroll {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 12px 16px calc(12px + env(safe-area-inset-bottom));
}
.head {
  display: flex;
  align-items: center;
  gap: 8px;
}
.h1 {
  margin: 0;
  font-size: @gtm-font-20;
  font-weight: 600;
  color: @gtm-text-1;
}
.count {
  flex: 1;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.hidden {
  display: none;
}
.notice {
  margin: 0;
  padding-left: 16px;
  font-size: @gtm-font-12;
  line-height: 20px;
  color: @gtm-text-1;
}
// 类型筛选：胶囊单选
.types {
  display: flex;
  gap: 8px;
}
.type {
  height: 28px;
  padding: 0 12px;
  font-size: @gtm-font-12;
  color: @gtm-text-2;
  background: @gtm-white;
  border: none;
  border-radius: 14px;
}
.typeActive {
  font-weight: 600;
  color: @gtm-primary;
  background: @gtm-primary-bg-10;
}
.list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}
// 文件卡片：白底圆角 12
.card {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
.cardHead {
  display: flex;
  align-items: center;
  gap: 12px;
}
// 文件图标：44 方块浅灰底圆角 8，深灰描边文档图标
.fileIcon {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  align-items: center;
  width: 44px;
  height: 44px;
  color: @gtm-text-2;
  background: @gtm-fill-2;
  border-radius: @gtm-radius-8;
}
.cardInfo {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.name {
  .text-ellipsis();
  font-size: @gtm-font-14;
  color: @gtm-text-1;
}
.sheet {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.ops {
  display: flex;
  gap: 16px;
  padding-top: 8px;
  border-top: 1px solid @gtm-border-2;
}
.link {
  padding: 0;
  font-size: @gtm-font-14;
  color: @gtm-primary;
  background: none;
  border: none;
}
.danger {
  margin-left: auto;
  color: @gtm-danger;
}
.empty {
  margin: 0;
  padding: 32px 0;
  font-size: @gtm-font-14;
  text-align: center;
  color: @gtm-text-3;
}
.previewSub {
  margin: 0 0 8px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
// 预览表格：横向滚动
.tableWrap {
  overflow-x: auto;
}
.table {
  width: max-content;
  min-width: 100%;
  font-size: @gtm-font-12;
  border-collapse: collapse;
  th,
  td {
    padding: 8px 12px;
    text-align: left;
    white-space: nowrap;
    border-bottom: 0.5px solid @gtm-fill-2;
  }
  th {
    font-weight: 600;
    color: @gtm-text-1;
    background: @gtm-fill-2;
  }
  td {
    color: @gtm-text-2;
  }
}
</style>
