<template>
  <div :class="$style.searchPanel">
    <!-- 搜索输入框 -->
    <n-input
      ref="inputRef"
      v-model:value="searchKeyword"
      placeholder="输入关键词搜索"
      size="small"
      clearable
      :class="$style.searchInput"
      @keydown.enter="handleApply"
      @update:value="handleInputChange"
    >
      <template #prefix>
        <SvgImg name="ico-search" :size="14" />
      </template>
    </n-input>

    <!-- 匹配结果列表（有输入时才展示） -->
    <n-scrollbar v-if="debouncedKeyword" :style="{ maxHeight: '260px' }">
      <template v-if="matchedValues.length > 0">
        <div
          v-for="(item, index) in matchedValues"
          :key="index"
          :class="$style.resultItem"
          @click="handleSelectItem(item)"
        >
          <span :class="$style.resultText">{{ item }}</span>
        </div>
      </template>
      <div v-else :class="$style.noResult">
        <NoData text="无匹配结果" />
      </div>
    </n-scrollbar>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch } from 'vue';
import { NInput, NScrollbar } from 'naive-ui';

interface RowData {
  [key: string]: string;
}

const props = defineProps<{
  field: string;
  candidates: RowData[];
  currentFilter?: string;
}>();

const emit = defineEmits<{
  (e: 'apply', keyword: string): void;
  (e: 'clear'): void;
}>();

const inputRef = ref();
// 与输入框文本同步初始化，面板重开时候选项与文本联动
const searchKeyword = ref(props.currentFilter || '');
const debouncedKeyword = ref(props.currentFilter || '');

let debounceTimer: ReturnType<typeof setTimeout> | null = null;

/** 300ms debounce 搜索输入；清空时同步清除筛选 */
function handleInputChange(value: string) {
  if (!value) {
    debouncedKeyword.value = '';
    emit('clear');
    return;
  }
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debouncedKeyword.value = value;
  }, 300);
}

/** 基于 debounce 后的关键词做模糊匹配，最多 10 条；无输入时不展示 */
const matchedValues = computed(() => {
  const keyword = debouncedKeyword.value.toLowerCase();
  if (!keyword) {
    return [];
  }

  const matched: string[] = [];
  const seen = new Set<string>();
  for (const row of props.candidates) {
    const val = String(row[props.field] || '');
    if (val && !seen.has(val) && val.toLowerCase().includes(keyword)) {
      seen.add(val);
      matched.push(val);
      if (matched.length >= 10) break;
    }
  }
  return matched;
});

/** 回车：以当前输入关键词应用筛选 */
function handleApply() {
  emit('apply', searchKeyword.value);
}

/** 点击匹配行：以该行对应列值精确筛选 */
function handleSelectItem(value: string) {
  searchKeyword.value = value;
  emit('apply', value);
}

/** 面板打开时同步 currentFilter */
watch(
  () => props.currentFilter,
  (val) => {
    searchKeyword.value = val || '';
    debouncedKeyword.value = val || '';
  },
);
</script>

<style module lang="less">
.searchPanel {
  width: 220px;
  padding: 8px;
}

.searchInput {
  margin-bottom: 8px;
}

.resultItem {
  padding: 4px 8px;
  border-radius: 4px;
  cursor: pointer;
  transition: background-color 0.15s;

  &:hover {
    background-color: @content-background;
  }
}

.resultText {
  font-size: @font-s;
  color: @black;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}

.noResult {
  padding: 12px 8px;
  text-align: center;
  color: @text-color-light;
  font-size: @font-s;
}
</style>
