<template>
  <gtm-sheet :show="show" title="筛选" flush height="540px" @update:show="emit('update:show', $event)">
    <div :class="$style.layout">
      <!-- 左侧分组导航（Figma sidebar-item：选中白底 + 主色竖条，其余灰底） -->
      <nav :class="$style.sidebar">
        <button
          v-for="(section, index) in sections"
          :key="section.key"
          type="button"
          :class="[
            $style.item,
            section.key === activeKey && $style.itemActive,
            index === activeIndex - 1 && $style.itemBeforeActive,
            index === activeIndex + 1 && $style.itemAfterActive,
          ]"
          @click="activeKey = section.key"
        >
          {{ section.title }}
        </button>
        <div :class="[$style.filler, activeIndex === sections.length - 1 && $style.fillerAfterActive]" />
      </nav>

      <!-- 右侧选项 / 空状态（Figma Empty/默认） -->
      <div :class="$style.content">
        <!-- 弹窗搜索分组：入口 + 已选项（点击已选项取消） -->
        <template v-if="activeSection?.popup">
          <button type="button" :class="$style.entry" @click="pickerVisible = true">
            <gtm-icon name="search" :size="16" />
            <span :class="$style.entryText">{{ activeSection.searchPlaceholder || '请输入关键字搜索' }}</span>
          </button>
          <div v-if="activeSection.max" :class="$style.hint">最多选择 {{ activeSection.max }} 个</div>
          <div v-if="selectedValues.length" :class="$style.options">
            <button
              v-for="value in selectedValues"
              :key="value"
              type="button"
              :class="[$style.option, $style.active]"
              @click="handlePopupToggle(activeSection, value)"
            >
              {{ value }}
            </button>
          </div>
          <div v-else :class="$style.empty">
            <img :src="emptyUrl" alt="" :class="$style.emptyImage" />
            <span :class="$style.emptyText">暂未选择，点击上方搜索选择</span>
          </div>
        </template>
        <!-- 可搜索分组：关键字远程搜索选项 -->
        <gtm-search-bar
          v-else-if="activeSection?.searchable"
          :model-value="keywords[activeSection.key] || ''"
          :placeholder="activeSection.searchPlaceholder || '请输入关键字搜索'"
          :class="$style.search"
          @update:model-value="handleSearch(activeSection.key, $event)"
        />
        <!-- 分组操作入口（如新建活动） -->
        <button
          v-if="activeSection?.actionLabel"
          type="button"
          :class="$style.action"
          @click="emit('action', activeSection.key)"
        >
          <van-icon name="plus" size="14" />
          {{ activeSection.actionLabel }}
        </button>
        <van-loading v-if="!activeSection?.popup && activeSection?.loading" size="20" :class="$style.loading" />
        <template v-else-if="!activeSection?.popup && activeSection && activeOptions.length">
          <div v-if="activeSection.multiple && activeSection.max" :class="$style.hint">
            最多选择 {{ activeSection.max }} 个
          </div>
          <div :class="$style.options">
            <button
              v-for="option in activeOptions"
              :key="option.value"
              type="button"
              :class="[$style.option, isSelected(activeSection, option.value) && $style.active]"
              @click="toggle(activeSection, option.value)"
            >
              {{ option.label }}
            </button>
          </div>
        </template>
        <div v-else-if="!activeSection?.popup" :class="$style.empty">
          <img :src="emptyUrl" alt="" :class="$style.emptyImage" />
          <span :class="$style.emptyText">{{ activeSection?.searchable ? '暂无匹配内容，请输入关键字搜索' : '暂无筛选内容' }}</span>
        </div>
      </div>
    </div>
    <template #footer>
      <van-button block @click="emit('reset')"> 重置 </van-button>
      <van-button block type="primary" @click="handleConfirm"> 确定 </van-button>
    </template>

    <!-- 型号搜索弹窗（popup 分组） -->
    <gtm-model-picker
      v-if="activeSection?.popup"
      v-model:show="pickerVisible"
      :title="`选择${activeSection.title}`"
      :placeholder="activeSection.searchPlaceholder"
      :options="activeSection.options.filter((item) => item.value)"
      :selected="selectedValues"
      :multiple="activeSection.multiple"
      :max="activeSection.max"
      :loading="activeSection.loading"
      @search="handleSearch(activeSection.key, $event)"
      @toggle="handlePopupToggle(activeSection, $event)"
    />
  </gtm-sheet>
</template>

<script setup lang="ts">
/*
 * @Description: 通用筛选底部弹窗（Figma 底部弹窗_筛选）：左侧分组导航 + 右侧单选/多选项，草稿编辑，确定后回传
 *   分组由页面按草稿动态计算（如品类 → 品类细分联动），切换某项时可清空依赖项（resetKeys）
 */
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import emptyUrl from '@/assets/empty.png';
import GtmIcon from './gtm-icon.vue';
import GtmModelPicker from './gtm-model-picker.vue';
import GtmSearchBar from './gtm-search-bar.vue';
import GtmSheet from './gtm-sheet.vue';
import type { FilterDraft, IFilterSection } from './types';

interface Props {
  show: boolean; // 是否显示
  value: FilterDraft; // 已提交的筛选值
  buildSections: (draft: FilterDraft) => IFilterSection[]; // 按草稿计算分组
}

const props = defineProps<Props>();
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'confirm', value: FilterDraft): void;
  (e: 'reset'): void;
  (e: 'change', value: FilterDraft): void;
  (e: 'search', key: string, keyword: string): void;
  (e: 'action', key: string): void;
}>();

// 草稿
const draft = ref<FilterDraft>({});
// 当前选中的分组
const activeKey = ref('');

// 分组
const sections = computed(() => props.buildSections(draft.value));
// 当前分组下标（找不到时回落到第一个）
const activeIndex = computed(() => Math.max(
  sections.value.findIndex((section) => section.key === activeKey.value),
  0,
));
// 当前分组
const activeSection = computed(() => sections.value[activeIndex.value]);
// 可搜索分组的关键字（按分组 key 记录）
const keywords = ref<Record<string, string>>({});
// 型号搜索弹窗是否显示
const pickerVisible = ref(false);
// 当前分组已选值
const selectedValues = computed<string[]>(() => {
  const section = activeSection.value;
  const current = section ? draft.value[section.key] : undefined;
  return (Array.isArray(current) ? current : [current]).filter((value): value is string => Boolean(value));
});
// 当前分组展示的选项：可搜索分组补上已选但不在本次搜索结果中的值，保证已选项可见、可取消
const activeOptions = computed(() => {
  const section = activeSection.value;
  if (!section) {
    return [];
  }
  if (!section.searchable) {
    return section.options;
  }
  const current = draft.value[section.key];
  const selected = (Array.isArray(current) ? current : [current]).filter(Boolean);
  const exists = new Set(section.options.map((item) => item.value));
  const extra = selected.filter((value) => !exists.has(value)).map((value) => ({ label: value, value }));
  return [...extra, ...section.options];
});

watch(
  () => [props.show, props.value],
  () => {
    draft.value = JSON.parse(JSON.stringify(props.value)) as FilterDraft;
  },
  { immediate: true },
);

// 每次打开默认定位到第一个分组
watch(
  () => props.show,
  (show) => {
    if (show) {
      activeKey.value = sections.value[0]?.key || '';
      keywords.value = {};
    }
  },
);

// 草稿变化通知页面（用于按草稿异步加载联动选项，如品牌 → 型号）
watch(draft, (value) => emit('change', value));

/**
 * 是否选中
 * @param {IFilterSection} section 分组
 * @param {string} value 选项值
 * @returns {boolean} 是否选中
 */
function isSelected(section: IFilterSection, value: string): boolean {
  const current = draft.value[section.key];
  return Array.isArray(current) ? current.includes(value) : current === value;
}

/**
 * 切换选项
 * @param {IFilterSection} section 分组
 * @param {string} value 选项值
 */
function toggle(section: IFilterSection, value: string): void {
  const next: FilterDraft = { ...draft.value };
  if (section.multiple) {
    const list = Array.isArray(next[section.key]) ? [...(next[section.key] as string[])] : [];
    const index = list.indexOf(value);
    if (index > -1) {
      list.splice(index, 1);
    } else if (section.max && list.length >= section.max) {
      showToast(`最多选择 ${section.max} 个`);
      return;
    } else {
      list.push(value);
    }
    next[section.key] = list;
  } else {
    if (next[section.key] === value) {
      return;
    }
    next[section.key] = value;
    Object.assign(next, section.resets || {});
  }
  draft.value = next;
}

/**
 * 弹窗搜索分组切换：多选同 toggle；单选再次点击已选项则清空
 * @param {IFilterSection} section 分组
 * @param {string} value 选项值
 */
function handlePopupToggle(section: IFilterSection, value: string): void {
  if (section.multiple) {
    toggle(section, value);
    return;
  }
  const isCurrent = draft.value[section.key] === value;
  draft.value = { ...draft.value, [section.key]: isCurrent ? '' : value, ...(section.resets || {}) };
}

/**
 * 输入搜索关键字：记录并通知页面按关键字加载选项
 * @param {string} key 分组 key
 * @param {string} keyword 关键字
 */
function handleSearch(key: string, keyword: string): void {
  keywords.value = { ...keywords.value, [key]: keyword };
  emit('search', key, keyword);
}
/**
 * 确定
 */
function handleConfirm(): void {
  emit('confirm', draft.value);
  emit('update:show', false);
}
</script>

<style module lang="less">
.layout {
  display: flex;
  height: 396px;
  max-height: 50vh;
}

.sidebar {
  display: flex;
  flex-shrink: 0;
  flex-direction: column;
  min-width: 80px;
  overflow-y: auto;
  background: @gtm-white;
}

.item {
  flex-shrink: 0;
  position: relative;
  padding: 12px;
  font-size: @gtm-font-14;
  line-height: 20px;
  text-align: left;
  white-space: nowrap;
  color: @gtm-text-1;
  background: @gtm-fill-2;
  border: none;
  border-radius: 0;
}

// 选中项：白底 + 左侧 3×16 主色竖条
.itemActive {
  font-weight: 500;
  color: @gtm-primary;
  background: @gtm-white;

  &::before {
    content: '';
    position: absolute;
    top: 14px;
    left: 0;
    width: 3px;
    height: 16px;
    background: @gtm-primary;
    border-radius: 2px;
  }
}

// 选中项上下相邻的灰底项做圆角衔接
.itemBeforeActive {
  border-bottom-right-radius: @gtm-radius-8;
}

.itemAfterActive {
  border-top-right-radius: @gtm-radius-8;
}

.filler {
  flex: 1;
  min-height: 0;
  background: @gtm-fill-2;
}

.fillerAfterActive {
  border-top-right-radius: @gtm-radius-8;
}

.content {
  flex: 1;
  min-width: 0;
  padding: 12px 16px;
  overflow-y: auto;
}

.search {
  margin: -12px -16px 8px;
}
.loading {
  display: flex;
  justify-content: center;
  padding: 24px 0;
}

// 弹窗搜索入口：灰色圆角，样式与搜索栏输入一致
.entry {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  height: 32px;
  margin-bottom: 12px;
  padding: 0 12px;
  font-size: @gtm-font-14;
  text-align: left;
  color: @gtm-text-3;
  background: @gtm-fill-2;
  border: none;
  border-radius: 16px;
}

.entryText {
  .text-ellipsis();
  min-width: 0;
}

// 分组操作入口：主色文字按钮
.action {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 12px;
  padding: 0;
  font-size: @gtm-font-14;
  line-height: 20px;
  color: @gtm-primary;
  background: transparent;
  border: none;
}
.hint {
  margin-bottom: 8px;
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

.options {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.option {
  min-height: 32px;
  padding: 5px 12px;
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-1;
  background: @gtm-fill-2;
  border: 0.5px solid transparent;
  border-radius: 16px;
}

.active {
  font-weight: 500;
  color: @gtm-primary;
  background: @gtm-primary-1;
  border-color: @gtm-primary;
}

.empty {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 8px;
  height: 100%;
}

.emptyImage {
  width: 98px;
  height: 98px;
}

.emptyText {
  font-size: @gtm-font-12;
  line-height: 18px;
  color: @gtm-text-3;
}
</style>
