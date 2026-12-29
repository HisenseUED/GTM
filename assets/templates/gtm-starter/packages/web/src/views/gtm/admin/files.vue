<template>
  <!-- 管理中心 · 文件库（样式对齐智能投放助手管理中心）：灰底顶栏 + 灰底侧栏 + 白底内容区 -->
  <div :class="$style.page">
    <header :class="$style.top">
      <button type="button" :class="$style.back" aria-label="返回对话" title="返回对话" @click="goBack">
        <icon-left :size="18" />
      </button>
      <gtm-logo :size="36" :class="$style.logo" />
      <span :class="$style.product">GTM竞价策略助手</span>
      <!-- 右上角：头像 + 名字（点击弹出退出登录） -->
      <n-popover trigger="click" placement="bottom-end" raw :show-arrow="false" :theme-overrides="USER_POPOVER_OVERRIDES">
        <template #trigger>
          <button type="button" :class="$style.user" aria-label="用户菜单">
            <span :class="$style.avatar">{{ avatarText }}</span>
            <span :class="$style.name">{{ gtmStore.mscUser?.userName || '--' }}</span>
          </button>
        </template>
        <div :class="$style.userMenu">
          <button type="button" :class="$style.logout" :disabled="logoutLoading" @click="handleLogout">
            <icon-poweroff :size="16" />
            <span>退出登录</span>
          </button>
        </div>
      </n-popover>
    </header>
    <div :class="$style.body">
      <main :class="$style.main">
        <div :class="$style.content">
          <div :class="$style.head">
            <div :class="$style.headText">
              <h1 :class="$style.h1">文件库</h1>
              <span :class="$style.count" aria-live="polite">共 {{ files.length }} 个文件（最多 {{ FILE_LIB_MAX }} 个）</span>
            </div>
            <n-button type="primary" @click="chooseFiles">
              <template #icon><icon-plus :size="14" /></template>
              上传表格
            </n-button>
            <input
              ref="inputRef"
              type="file"
              multiple
              :accept="FILE_ACCEPT.join(',')"
              :class="$style.hidden"
              @change="handlePick"
            />
          </div>
          <!-- 上传说明：用途 / 上传要求 / 数据格式合并为一条提示 -->
          <gtm-alert v-if="noticeVisible" type="info" closable :class="$style.banner" @close="noticeVisible = false">
            <ul :class="$style.notice">
              <li>
                <b>用途：</b>上传个人 Excel/CSV 后可在对话中选择文件进行数据分析；仅自己可见。
              </li>
              <li>
                <b>上传要求：</b>仅支持 .xlsx / .csv（旧版 .xls 请先另存为 .xlsx）；单文件不超过 20MB，单次最多同时上传
                {{ FILE_UPLOAD_MAX }} 个文件；每人最多保留 {{ FILE_LIB_MAX }} 个最新文件（超出自动删除最旧）。
              </li>
              <li>
                <b>数据格式：</b>Excel 仅使用第一个工作表；第一行必须是标准表头（列名非空且不重复），第二行起为数据；不支持合并单元格与多级表头。
              </li>
            </ul>
          </gtm-alert>
          <!-- 工具栏：搜索 + 类型筛选 + 重置，右侧数量与刷新 -->
          <div :class="$style.toolbar">
            <div :class="$style.search">
              <n-input v-model:value="keyword" placeholder="搜索文件名" clearable />
            </div>
            <div :class="$style.typeSelect">
              <n-select v-model:value="typeFilter" :options="TYPE_OPTIONS" />
            </div>
            <n-button @click="resetFilters">重置</n-button>
            <span :class="$style.count" aria-live="polite">当前列表 {{ rows.length }} 个文件</span>
            <n-tooltip placement="top">
              <template #trigger>
                <button type="button" :class="$style.refresh" aria-label="刷新列表" @click="refresh">
                  <icon-refresh :size="16" />
                </button>
              </template>
              刷新列表
            </n-tooltip>
          </div>
          <div :class="$style.tableWrap">
            <table :class="$style.table">
              <thead>
                <tr>
                  <th :class="$style.colName">文件名</th>
                  <th :class="$style.colType">类型</th>
                  <th :class="$style.colNum">大小</th>
                  <th :class="$style.colNum">列数</th>
                  <th :class="$style.colNum">行数</th>
                  <th :class="$style.colTime">上传时间</th>
                  <th :class="[$style.colOp, $style.sticky]">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="file in rows" :key="file.id">
                  <td :class="$style.nameCell">
                    <div :class="$style.nameWrap">
                      <gtm-file-icon :name="file.name" :size="40" />
                      <div :class="$style.nameText">
                        <b :title="file.name">{{ file.name }}</b>
                        <small>工作表：{{ file.sheet }}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span :class="$style.tag">{{ fileExtOf(file.name) }}</span>
                  </td>
                  <td :class="$style.num">{{ formatFileSize(file.size) }}</td>
                  <td :class="$style.num">{{ file.columns.length }}</td>
                  <td :class="$style.num">{{ file.rowCount }}</td>
                  <td>{{ formatFileTime(file.uploadedAt) }}</td>
                  <td :class="[$style.colOp, $style.sticky]">
                    <div :class="$style.ops">
                      <button type="button" :class="$style.link" @click="openPreview(file, 'data')">预览</button>
                      <button type="button" :class="$style.link" @click="openPreview(file, 'schema')">表结构</button>
                      <button type="button" :class="[$style.link, $style.danger]" @click="confirmRemove(file)">
                        删除
                      </button>
                    </div>
                  </td>
                </tr>
                <tr v-if="!rows.length">
                  <td colspan="7" :class="$style.empty">未找到符合条件的文件</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
    <!-- 预览 / 表结构 -->
    <gtm-modal v-model:show="previewShow" :title="previewFile?.name || ''" size="lg" flush-top>
      <!-- 副标题：首个工作表 / 行列数 / 预览行数 -->
      <template #title-extra>
        <span v-if="previewFile" :class="$style.modalSub">
          <span>首个工作表：{{ previewFile.sheet }}</span>
          <span>{{ previewFile.rowCount }} 行数据 × {{ previewFile.columns.length }} 列</span>
          <span v-if="previewMode === 'data'">仅展示前 5 行</span>
        </span>
      </template>
      <template v-if="previewFile">
        <div :class="$style.modalTable">
          <table v-if="previewMode === 'data'" :class="$style.table">
            <thead>
              <tr>
                <th v-for="col in previewFile.columns" :key="col">{{ col }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, index) in previewFile.rows" :key="index">
                <td v-for="(cell, cellIndex) in row" :key="cellIndex" :title="cell">{{ cell }}</td>
              </tr>
            </tbody>
          </table>
          <table v-else :class="$style.table">
            <thead>
              <tr>
                <th :class="$style.schemaName">列名</th>
                <th :class="$style.schemaType">类型</th>
                <th>样例值</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(col, index) in previewFile.columns" :key="col">
                <td>{{ col }}</td>
                <td>
                  <span :class="[$style.typeTag, $style[`type_${inferColumnType(previewFile, index)}`]]">
                    {{ inferColumnType(previewFile, index) }}
                  </span>
                </td>
                <td :class="$style.sample" :title="sampleOfColumn(previewFile, index)">{{ sampleOfColumn(previewFile, index) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </gtm-modal>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: 管理中心 · 文件库：上传 / 预览 / 表结构 / 删除个人 Excel、CSV，与对话框文件库共用同一份数据
 */
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { NButton, NInput, NPopover, NSelect, NTooltip, useMessage } from 'naive-ui';
import {
  IconLeft,
  IconPlus,
  IconPoweroff,
  IconRefresh,
} from '@arco-design/web-vue/es/icon';
import { GTM_ROUTES } from '@chatbi/shared/constants/gtm';
import { useGtmStore } from '@chatbi/shared/store/modules/gtm';
import type { IGtmFile } from '@chatbi/shared/types/gtm-files';
import {
  FILE_ACCEPT,
  FILE_LIB_MAX,
  FILE_UPLOAD_MAX,
  FILE_TIPS,
  fileExtOf,
  formatFileSize,
  formatFileTime,
  inferColumnType,
  sampleOfColumn,
  useGtmFiles,
  validateFile,
} from '@chatbi/shared/utils/gtm-files';
import { useGtmDeleteConfirm } from '@/hooks/use-gtm-delete-confirm';
import GtmAlert from '@/components/gtm/gtm-alert.vue';
import GtmFileIcon from '@/components/gtm/gtm-file-icon.vue';
import GtmLogo from '@/components/gtm/gtm-logo.vue';
import GtmModal from '@/components/gtm/gtm-modal.vue';
// 用户菜单浮层：去掉 Popover 自带阴影 / 圆角，外观由 userMenu 承担
const USER_POPOVER_OVERRIDES = { boxShadow: 'none', borderRadius: '12px', color: 'transparent' };
const router = useRouter();
const message = useMessage();
const deleteConfirm = useGtmDeleteConfirm();
const gtmStore = useGtmStore();
const { list: files, addFiles, removeFile } = useGtmFiles();
const inputRef = ref<HTMLInputElement | null>(null);
// 类型筛选项
const TYPE_OPTIONS = [
  { label: '全部类型', value: 'all' },
  { label: 'XLSX', value: 'XLSX' },
  { label: 'CSV', value: 'CSV' },
];
// 筛选：文件名关键字 + 类型
// 上传说明提示：可关闭，再次进入页面重新提示
const noticeVisible = ref(true);
const keyword = ref('');
const typeFilter = ref('all');
// 退出登录请求中
const logoutLoading = ref(false);
// 预览弹窗
const previewShow = ref(false);
const previewFile = ref<IGtmFile | null>(null);
const previewMode = ref<'data' | 'schema'>('data');
const avatarText = computed(() => (gtmStore.mscUser?.userName || 'G').slice(0, 1));
// 筛选后的文件
const rows = computed(() =>
  files.value.filter(
    (item) =>
      (typeFilter.value === 'all' || fileExtOf(item.name) === typeFilter.value) &&
      (!keyword.value.trim() || item.name.toLowerCase().includes(keyword.value.trim().toLowerCase())),
  ),
);
/**
 * 返回上一页（无历史时回到每日重点工作）
 */
function goBack(): void {
  if (window.history.length > 1) {
    router.back();
  } else {
    router.push({ name: GTM_ROUTES.daily });
  }
}
/**
 * 重置筛选
 */
function resetFilters(): void {
  keyword.value = '';
  typeFilter.value = 'all';
}
/**
 * 刷新列表（演示：重置筛选并提示）
 */
function refresh(): void {
  resetFilters();
  message.success('已刷新');
}
/**
 * 退出登录
 * @returns {Promise<void>} 完成
 */
async function handleLogout(): Promise<void> {
  if (logoutLoading.value) {
    return;
  }
  logoutLoading.value = true;
  try {
    await gtmStore.logout();
  } catch (error) {
    message.error('退出登录失败，请稍后重试');
  } finally {
    logoutLoading.value = false;
  }
}
/**
 * 打开文件选择
 */
function chooseFiles(): void {
  inputRef.value?.click();
}
/**
 * 选择后校验并上传
 * @param {Event} event 变更事件
 */
async function handlePick(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const picked = Array.from(input.files || []);
  input.value = '';
  if (picked.length > FILE_UPLOAD_MAX) {
    message.warning(FILE_TIPS.count);
  }
  const valid: File[] = [];
  picked.slice(0, FILE_UPLOAD_MAX).forEach((file) => {
    const error = validateFile(file);
    if (error) {
      message.error(error);
    } else {
      valid.push(file);
    }
  });
  if (!valid.length) {
    return;
  }
  const overflow = files.value.length + valid.length > FILE_LIB_MAX;
  await addFiles(valid);
  message.success(overflow ? `上传成功，${FILE_TIPS.libFull}` : '上传成功');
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
 */
function confirmRemove(file: IGtmFile): void {
  deleteConfirm.confirmDelete({
    content: `确定删除「${file.name}」吗？删除后不可恢复。`,
    onConfirm: () => {
      removeFile(file.id);
      message.success('已删除');
    },
  });
}
</script>
<style module lang="less">
.page {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
  font-size: @gtm-font-14;
  line-height: 1.5;
  color: @gtm-text-1;
  background: @gtm-white;
}
// 顶栏：与侧栏同一灰底，贯穿全宽
.top {
  display: flex;
  flex-shrink: 0;
  gap: 8px;
  align-items: center;
  height: 56px;
  padding: 0 16px;
  background: @gtm-fill-1;
  border-bottom: 1px solid @gtm-border-2;
}
.back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  color: @gtm-text-2;
  cursor: pointer;
  background: none;
  border: none;
  border-radius: 50%;
  transition:
    background 0.15s,
    color 0.15s;
  &:hover {
    color: @gtm-text-1;
    background: @gtm-fill-2;
  }
}
.logo {
  margin-left: 4px;
}
.product {
  margin-left: 4px;
  font-size: 16px;
  font-weight: 600;
  color: @gtm-text-1;
}
.user {
  display: flex;
  gap: 8px;
  align-items: center;
  height: 40px;
  padding: 0 10px 0 6px;
  margin-left: auto;
  cursor: pointer;
  background: none;
  border: none;
  border-radius: 9999px;
  transition: background 0.15s;
  &:hover {
    background: @gtm-fill-2;
  }
}
.avatar {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 30px;
  height: 30px;
  font-size: 13px;
  color: @gtm-white;
  background: @gtm-primary;
  border-radius: 50%;
}
.name {
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}
.userMenu {
  padding: 6px;
  overflow: hidden;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}
.logout {
  display: flex;
  gap: 10px;
  align-items: center;
  width: 100%;
  height: 40px;
  padding: 0 16px 0 12px;
  font-size: @gtm-font-14;
  line-height: 1;
  color: @gtm-danger;
  cursor: pointer;
  background: none;
  border: none;
  border-radius: 8px;
  &:hover {
    background: @gtm-danger-bg;
  }
  &:disabled {
    cursor: not-allowed;
    opacity: 0.6;
  }
}
.body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
// 左侧导航：灰底 240 宽，选中项白底加粗
.main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
  background: @gtm-white;
}
.content {
  flex: 1;
  padding: 26px 28px 60px;
  overflow: auto;
}
.head {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
  max-width: 1440px;
  margin: 0 auto 20px;
}
// 页面标题块：标题 + 文件数量说明（与 GtmPage 标题栏同规格：20 加粗 / 说明 12 text-3）
.headText {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.h1 {
  margin: 0;
  font-size: @gtm-font-20;
  font-weight: 600;
  line-height: 28px;
  color: @gtm-text-1;
}
.hidden {
  display: none;
}
.banner {
  max-width: 1440px;
  margin: 0 auto 16px;
}
.notice {
  padding: 0;
  margin: 0;
  list-style: none;
  li + li {
    margin-top: 4px;
  }
  b {
    font-weight: 600;
  }
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  max-width: 1440px;
  margin: 0 auto 12px;
}
.search {
  width: 200px;
}
.typeSelect {
  width: 130px;
}
.count {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-left: auto;
  color: @gtm-primary;
  cursor: pointer;
  background: transparent;
  border: none;
  border-radius: 6px;
  &:hover {
    background: @gtm-fill-2;
  }
}
// 表格（统一表格规范，同对话数据结果表）：外框 1px 圆角 4、表头 fill-1 加粗、行高 40、仅横向分割线、悬停 fill-1（不透明，固定列不透字）
.tableWrap {
  max-width: 1440px;
  margin: 0 auto;
  overflow: auto;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 4px;
}
.table {
  width: 100%;
  font-size: @gtm-font-14;
  line-height: 22px;
  white-space: nowrap;
  border-collapse: collapse;
  th,
  td {
    height: 40px;
    padding: 0 12px;
    text-align: left;
    border-bottom: 1px solid @gtm-fill-2;
  }
  th {
    font-weight: 600;
    color: @gtm-text-1;
    background: @gtm-fill-1;
  }
  td {
    max-width: 240px;
    padding-top: 8px;
    padding-bottom: 8px;
    overflow: hidden;
    color: @gtm-text-1;
    text-overflow: ellipsis;
  }
  tbody tr:hover td {
    background: @gtm-fill-1;
  }
  tbody tr:last-child td {
    border-bottom: 0;
  }
}
// 列宽：文件名自适应，数值列右对齐，操作列固定
.colName {
  min-width: 260px;
}
.colType {
  width: 90px;
}
.colNum {
  width: 100px;
  text-align: right !important;
}
.colTime {
  width: 170px;
}
.colOp {
  width: 160px;
  min-width: 160px;
}
.colIndex {
  width: 72px;
}
.num {
  font-variant-numeric: tabular-nums;
  text-align: right !important;
}
.sticky {
  position: sticky;
  right: 0;
  z-index: 1;
  background: @gtm-white;
  box-shadow: inset 8px 0 8px -8px rgba(0, 0, 0, 0.08);
}
th.sticky {
  background: @gtm-fill-1;
}
tr:hover td.sticky {
  background: @gtm-fill-1;
}
.nameWrap {
  display: flex;
  align-items: center;
  gap: 10px;
}
.nameText {
  min-width: 0;
  b {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
  }
}
.nameCell {
  max-width: 360px !important;
  b {
    display: block;
    overflow: hidden;
    font-size: @gtm-font-14;
    font-weight: 500;
    text-overflow: ellipsis;
  }
  small {
    font-size: @gtm-font-12;
    color: @gtm-text-3;
  }
}
.tag {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  font-size: @gtm-font-12;
  color: @gtm-text-2;
  background: @gtm-fill-2;
  border-radius: 4px;
}
.ops {
  display: flex;
  gap: 2px 4px;
  align-items: center;
}
.link {
  padding: 3px 6px;
  font-size: 13px;
  color: @gtm-primary;
  cursor: pointer;
  background: none;
  border: 0;
  border-radius: 4px;
  transition: background 0.15s;
  &:hover {
    background: @gtm-primary-bg-10;
  }
}
.danger {
  color: @gtm-danger;
  &:hover {
    background: @gtm-danger-bg;
  }
}
.empty {
  padding: 60px !important;
  color: @gtm-text-3 !important;
  text-align: center;
}
// 副标题：各项之间间距 16（字体、颜色由 GtmModal 的 title-extra 提供）
.modalSub {
  display: inline-flex;
  gap: 16px;
}
// 弹窗内表格：圆角外框；纵向滚动交给弹窗内容区，这里只处理横向溢出
.modalTable {
  overflow-x: auto;
  border: 1px solid @gtm-border-2;
  border-radius: 12px;
  .table {
    th,
    td {
      max-width: 360px;
      padding: 16px 24px;
      border-bottom: 1px solid @gtm-border-2;
    }
    th {
      background: @gtm-fill-1;
    }
    tbody tr:hover td {
      background: transparent;
    }
  }
}
.schemaName {
  width: 30%;
}
.schemaType {
  width: 20%;
}
// 类型标签：string 蓝、number 绿、date 橙
.typeTag {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  font-size: @gtm-font-14;
  font-weight: 500;
  border: 1px solid;
  border-radius: 6px;
}
.type_string {
  color: @gtm-link;
  background: @gtm-link-bg;
  border-color: @gtm-link-border;
}
.type_number {
  color: @gtm-success;
  background: @gtm-success-bg;
  border-color: @gtm-success-border;
}
.type_date {
  color: @gtm-warning;
  background: @gtm-warning-bg;
  border-color: @gtm-warning-border;
}
.sample {
  color: @gtm-text-3;
}
</style>
