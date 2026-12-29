<template>
  <!-- 文件库列表页：勾选最近上传的文件作为附件 -->
  <van-popup v-model:show="visible" position="bottom" round teleport="#gtmMobileLayout" :class="$style.popup">
    <header :class="$style.header">
      <button type="button" :class="$style.close" aria-label="关闭" @click="visible = false">
        <van-icon name="cross" size="16" />
      </button>
      <span :class="$style.title">附件</span>
      <!-- 管理：进入管理中心文件库 -->
      <button type="button" :class="$style.manage" @click="emit('manage')">管理</button>
    </header>
    <!-- 搜索 -->
    <div :class="$style.searchWrap">
      <gtm-search-bar v-model="keyword" plain placeholder="搜索文件名" />
    </div>
    <p :class="$style.tip">最近上传的 {{ list.length }} 个文件，单次最多选择 {{ FILE_UPLOAD_MAX }} 个</p>
    <!-- 文件卡片：与文件库列表一致（图标 + 文件名 + 大小 · 上传时间），无预览 / 表结构 / 删除，右侧勾选 -->
    <ul v-if="rows.length" :class="$style.list">
      <li
        v-for="item in rows"
        :key="item.id"
        :class="$style.item"
        @click="toggle(item.id)"
      >
        <span :class="$style.fileIcon"><gtm-icon name="file-text" :size="20" /></span>
        <div :class="$style.info">
          <span :class="$style.name">{{ item.name }}</span>
          <span :class="$style.meta">{{ formatFileSize(item.size) }} · {{ formatFileTime(item.uploadedAt) }}</span>
        </div>
        <gtm-checkbox :checked="checked.includes(item.id)" />
      </li>
    </ul>
    <p v-else :class="$style.empty">{{ keyword.trim() ? '未找到符合条件的文件' : '文件库暂无文件' }}</p>
    <footer :class="$style.footer">
      <van-button block round type="primary" :disabled="!checked.length" @click="onConfirm">
        确认{{ checked.length ? `（${checked.length}）` : '' }}
      </van-button>
    </footer>
  </van-popup>
</template>
<script setup lang="ts">
/*
 * @Description: 移动端「文件库」附件选择页：列出文件库最近 10 个文件，勾选（最多 3 个）后确认加入附件；右上角「管理」进入管理中心
 */
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import type { IGtmFile } from '@chatbi/shared/types/gtm-files';
import GtmIcon from '@/components/gtm/gtm-icon.vue';
import GtmCheckbox from '@/components/gtm/gtm-checkbox.vue';
import GtmSearchBar from '@/components/gtm/gtm-search-bar.vue';
import { FILE_TIPS, FILE_UPLOAD_MAX, formatFileSize, formatFileTime, useGtmFiles } from '@chatbi/shared/utils/gtm-files';
interface Props {
  maxCount: number; // 还可选择的文件数
}
const props = defineProps<Props>();
const visible = defineModel<boolean>('show', { default: false });
const emit = defineEmits<{
  (e: 'confirm', files: IGtmFile[]): void;
  (e: 'manage'): void;
}>();
const { list } = useGtmFiles();
// 搜索关键字
const keyword = ref('');
// 搜索后的文件
const rows = computed(() => {
  const key = keyword.value.trim().toLowerCase();
  return key ? list.value.filter((item) => item.name.toLowerCase().includes(key)) : list.value;
});
// 已勾选的文件 ID
const checked = ref<string[]>([]);
watch(visible, (value) => {
  if (value) {
    checked.value = [];
    keyword.value = '';
  }
});
/**
 * 勾选 / 取消勾选
 * @param {string} id 文件 ID
 */
function toggle(id: string): void {
  if (checked.value.includes(id)) {
    checked.value = checked.value.filter((item) => item !== id);
    return;
  }
  if (checked.value.length >= props.maxCount) {
    showToast(FILE_TIPS.count);
    return;
  }
  checked.value = [...checked.value, id];
}
/**
 * 确认：回传勾选的文件
 */
function onConfirm(): void {
  emit('confirm', list.value.filter((item) => checked.value.includes(item.id)));
  visible.value = false;
}
</script>
<style module lang="less">
.popup {
  top: calc(60px + env(safe-area-inset-top));
  --van-popup-background: @gtm-fill-1;
  background: @gtm-fill-1;
  display: flex;
  flex-direction: column;
  height: auto;
}
.header {
  position: relative;
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  height: 52px;
}
.close {
  position: absolute;
  left: 16px;
  padding: 0;
  color: @gtm-text-2;
  background: none;
  border: none;
}
.manage {
  position: absolute;
  right: 16px;
  padding: 0;
  font-size: @gtm-font-14;
  color: @gtm-primary;
  background: none;
  border: none;
}
.title {
  font-size: @gtm-font-16;
  font-weight: 600;
  color: @gtm-text-1;
}
.tip {
  margin: 0;
  padding: 0 16px 8px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.searchWrap {
  flex-shrink: 0;
  padding: 0 16px 8px;
}
.list {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 12px;
  min-height: 0;
  padding: 4px 16px 12px;
  margin: 0;
  overflow-y: auto;
  list-style: none;
}
// 卡片：与文件库列表卡片一致（白底圆角 12，无描边）
.item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: @gtm-white;
  border-radius: @gtm-radius-12;
}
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
.info {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.name {
  .text-ellipsis();
  font-size: @gtm-font-14;
  font-weight: 600;
  color: @gtm-text-1;
}
.meta {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}
.empty {
  padding: 48px 0;
  margin: 0;
  text-align: center;
  color: @gtm-text-3;
}
.footer {
  flex-shrink: 0;
  padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
}
</style>
