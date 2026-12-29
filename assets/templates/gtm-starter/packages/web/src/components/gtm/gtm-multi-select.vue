<template>
  <!-- 多选筛选（PRD V1.1 全局规则）：选项前带勾选框，点击即选中；首项「全部」清空已选；筛选框宽度固定，已选项用「、」连接，放不下时省略号 -->
  <div :class="$style.root">
    <n-popselect
      v-model:show="menuShow"
      :value="selectValue"
      :options="menuOptions"
      :render-label="renderLabel"
      :disabled="disabled"
      :class="$style.menu"
      multiple
      scrollable
      trigger="click"
      placement="bottom-start"
      @update:value="handleUpdate"
    >
      <button
        type="button"
        :class="[$style.trigger, menuShow && $style.active, disabled && $style.disabled]"
        :disabled="disabled"
        :aria-label="ariaLabel || allLabel"
        :title="modelValue.length ? displayText : ''"
      >
        <span :class="[$style.text, !modelValue.length && !allLabel && $style.placeholder]">
          {{ modelValue.length ? displayText : allLabel || placeholder }}
        </span>
        <n-icon :class="$style.arrow" :size="14"><chevron-down /></n-icon>
      </button>
      <template v-if="searchable" #header>
        <n-input
          v-model:value="keyword"
          size="small"
          clearable
          :placeholder="searchPlaceholder"
          :class="$style.search"
          @update:value="handleSearch"
          @keydown.stop
        />
      </template>
      <template #empty>
        <span :class="$style.empty">{{ loading ? '加载中…' : '暂无匹配内容' }}</span>
      </template>
    </n-popselect>
  </div>
</template>
<script setup lang="ts">
/*
 * @Description: GTM 多选筛选下拉（每日重点工作 / 我品价格巡检 / 竞品价格监控 / 竞品上新提醒 / 重点产品表现共用）
 *   - 值为数组，空数组表示「全部」
 *   - searchable：面板顶部搜索框；remote 时把关键字抛给页面远程加载，否则本地按名称过滤
 *   - max：最多可选数量（如竞品型号最多 5 个）
 */
import { computed, h, ref, watch } from 'vue';
import { NCheckbox, NIcon, NInput, NPopselect, useMessage } from 'naive-ui';
import type { SelectOption } from 'naive-ui';
import { ChevronDown } from '@vicons/carbon';
import { ALL_VALUE } from '@chatbi/shared/constants/gtm';
import type { IOption } from '@chatbi/shared/types/gtm';

interface Props {
  modelValue: string[]; // 已选值（空数组表示全部）
  options: IOption[]; // 候选项（不含「全部」）
  allLabel?: string; // 「全部」选项文案，如「全渠道」；为空时不提供全部项，未选时展示 placeholder
  placeholder?: string; // 未选时的占位文案
  ariaLabel?: string; // 无障碍名称
  searchable?: boolean; // 是否带搜索框
  remote?: boolean; // 远程搜索：关键字通过 search 事件交给页面
  searchPlaceholder?: string; // 搜索框占位
  loading?: boolean; // 远程加载中
  max?: number; // 最多可选数量
  disabled?: boolean; // 禁用
}

const props = withDefaults(defineProps<Props>(), {
  allLabel: '',
  placeholder: '请选择',
  ariaLabel: '',
  searchable: false,
  remote: false,
  searchPlaceholder: '输入关键字搜索',
  loading: false,
  max: 0,
  disabled: false,
});
const emit = defineEmits<{
  (e: 'update:modelValue', value: string[]): void;
  (e: 'search', keyword: string): void;
}>();

const message = useMessage();
// 面板显隐与搜索关键字（关闭面板时清空关键字）
const menuShow = ref(false);
const keyword = ref('');
watch(menuShow, (show) => {
  if (show && props.remote) {
    emit('search', '');
  }
  if (!show && keyword.value) {
    keyword.value = '';
    if (props.remote) {
      emit('search', '');
    }
  }
});

// 选项文案映射（已选但不在当前远程结果里的值，回退为值本身）
const labelMap = computed(() => new Map(props.options.map((item) => [item.value, item.label])));
// 已选文案：用「、」连接
const displayText = computed(() => props.modelValue.map((value) => labelMap.value.get(value) || value).join('、'));
// 传给面板的值：未选时视为选中「全部」
const selectValue = computed(() => (props.modelValue.length || !props.allLabel ? props.modelValue : [ALL_VALUE]));
// 面板选项：「全部」+ 已选但不在候选里的值 + 候选（本地搜索时按名称过滤）
const menuOptions = computed<SelectOption[]>(() => {
  const text = keyword.value.trim();
  const list = props.remote || !text ? props.options : props.options.filter((item) => item.label.includes(text));
  const exists = new Set(props.options.map((item) => item.value));
  const extra = props.modelValue.filter((value) => !exists.has(value)).map((value) => ({ label: value, value }));
  const all = props.allLabel && !text ? [{ label: props.allLabel, value: ALL_VALUE }] : [];
  return [...all, ...extra, ...list].map((item) => ({ label: item.label, value: item.value }));
});

/**
 * 选项前的勾选框（只做展示，点击整行即切换）
 * @param {SelectOption} option 选项
 * @returns {VNode} 选项内容
 */
function renderLabel(option: SelectOption) {
  const checked = selectValue.value.includes(String(option.value));
  return h('span', { class: 'gtm-multi-option' }, [
    h(NCheckbox, { checked, class: 'gtm-multi-option__check' }),
    h('span', { class: 'gtm-multi-option__label', title: String(option.label) }, String(option.label)),
  ]);
}

/**
 * 选择变化：点「全部」清空；选具体项时去掉「全部」；超过上限时提示并忽略
 * @param {string[]} next 面板给出的新值
 */
function handleUpdate(next: (string | number)[]): void {
  const values = next.map(String);
  const clickedAll = values.includes(ALL_VALUE) && !selectValue.value.includes(ALL_VALUE);
  const result = clickedAll ? [] : values.filter((value) => value !== ALL_VALUE);
  if (props.max && result.length > props.max) {
    message.warning(`最多选择 ${props.max} 个`);
    return;
  }
  emit('update:modelValue', result);
}

/**
 * 搜索关键字变化：远程搜索交给页面
 * @param {string} value 关键字
 */
function handleSearch(value: string): void {
  if (props.remote) {
    emit('search', value || '');
  }
}
</script>
<style module lang="less">
// 根节点承接页面传入的宽度类（如 .field 150px），触发器撑满根节点
.root {
  display: inline-flex;
  min-width: 0;
}

// 触发器：与 n-select 同尺寸同边框（高 34 / 圆角 3 / 内边距 0 26 0 12）
.trigger {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  height: 34px;
  padding: 0 28px 0 12px;
  font-family: inherit;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
  text-align: left;
  cursor: pointer;
  background: @gtm-white;
  border: 1px solid @gtm-border-2;
  border-radius: 3px;
  transition: border-color 0.3s, box-shadow 0.3s;

  &:hover {
    border-color: @gtm-primary;
  }
}

.active {
  border-color: @gtm-primary;
  box-shadow: 0 0 0 2px rgba(0, 170, 166, 0.2);
}

.disabled {
  cursor: not-allowed;
  background: @gtm-fill-1;

  &:hover {
    border-color: @gtm-border-2;
  }

  .text {
    color: @gtm-text-3;
  }
}

// 已选文案：单行，超出省略号
.text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.placeholder {
  color: @gtm-text-3;
}

.arrow {
  position: absolute;
  top: 50%;
  right: 10px;
  color: @gtm-text-3;
  transform: translateY(-50%);
}

.search {
  width: 100%;
}

.empty {
  font-size: @gtm-font-12;
  color: @gtm-text-3;
}

// 面板：最小宽 200；隐藏自带的右侧对勾（改用左侧勾选框）
.menu {
  min-width: 200px;

  :global(.n-base-select-menu__header) {
    padding: 8px;
  }

  :global(.n-base-select-option__check) {
    display: none;
  }

  :global(.gtm-multi-option) {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  // 勾选框只做展示，点击由整行处理
  :global(.gtm-multi-option__check) {
    pointer-events: none;
  }

  :global(.gtm-multi-option__label) {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
