<template>
  <!-- 型号搜索选择页：搜索（关键字远程加载）+ 多选结果列表，关闭返回时由父级提交选择 -->
  <van-popup
    :show="show"
    position="right"
    teleport="body"
    :style="{ width: '100%', height: '100%' }"
    :class="$style.popup"
    @update:show="emit('update:show', $event)"
  >
    <van-nav-bar :title="title" left-arrow :border="false" @click-left="emit('update:show', false)" />
    <gtm-search-bar v-model="keyword" :placeholder="placeholder" />
    <div :class="$style.content">
      <van-loading v-if="loading" size="20" :class="$style.loading" />
      <ul v-else-if="list.length" :class="$style.list">
        <li v-for="item in list" :key="item.value" :class="$style.item" @click="handleToggle(item.value)">
          <span :class="$style.name">
            <template v-for="part in splitByKeyword(item.label)" :key="`${part.hit}-${part.text}`">
              <em v-if="part.hit" :class="$style.hit">{{ part.text }}</em>
              <template v-else>{{ part.text }}</template>
            </template>
          </span>
          <van-icon
            :name="selected.includes(item.value) ? 'checked' : 'circle'"
            size="20"
            :class="[$style.check, selected.includes(item.value) && $style.checked]"
          />
        </li>
      </ul>
      <gtm-empty v-else />
    </div>
    <!-- 确定 -->
    <div v-if="multiple" :class="$style.footer">
      <van-button block round type="primary" @click="emit('update:show', false)">
        确定{{ selected.length ? `（${selected.length}）` : '' }}
      </van-button>
    </div>
  </van-popup>
</template>

<script setup lang="ts">
/*
 * @Description: 通用型号搜索多选页：选项由父级按关键字远程加载，已选但不在当前结果中的型号置顶，最多可选 max 个
 */
import { computed, ref, watch } from 'vue';
import { showToast } from 'vant';
import type { IOption } from '@chatbi/shared/types/gtm';
import GtmEmpty from './gtm-empty.vue';
import GtmSearchBar from './gtm-search-bar.vue';

interface Props {
  show: boolean; // 是否显示
  title?: string; // 标题
  placeholder?: string; // 搜索占位
  options: IOption[]; // 当前搜索结果
  selected: string[]; // 已选型号
  multiple?: boolean; // 是否多选（单选时选中后自动返回）
  max?: number; // 最多可选个数
  loading?: boolean; // 选项加载中
}
interface IKeywordPart {
  text: string; // 文本片段
  hit: boolean; // 是否命中关键字
}

const props = withDefaults(defineProps<Props>(), {
  title: '选择型号',
  placeholder: '请输入型号',
  multiple: true,
  max: 0,
  loading: false,
});
const emit = defineEmits<{
  (e: 'update:show', value: boolean): void;
  (e: 'search', keyword: string): void;
  (e: 'toggle', value: string): void;
}>();

// 搜索关键字
const keyword = ref('');
// 展示列表：已选但不在当前结果中的型号置顶，保证可见、可取消
const list = computed<IOption[]>(() => {
  const exists = new Set(props.options.map((item) => item.value));
  const extra = props.selected.filter((value) => !exists.has(value)).map((value) => ({ label: value, value }));
  return [...extra, ...props.options];
});

// 关键字变化：通知父级远程搜索
watch(keyword, (value) => emit('search', value));

// 每次打开重置关键字
watch(
  () => props.show,
  (visible) => {
    if (visible) {
      keyword.value = '';
    }
  },
);

/**
 * 将文本按关键字拆分，用于高亮命中部分
 * @param {string} text 型号文本
 * @returns {IKeywordPart[]} 片段列表
 */
function splitByKeyword(text: string): IKeywordPart[] {
  const key = keyword.value.trim();
  const index = key ? text.toLowerCase().indexOf(key.toLowerCase()) : -1;
  if (index < 0) {
    return [{ text, hit: false }];
  }
  return [
    { text: text.slice(0, index), hit: false },
    { text: text.slice(index, index + key.length), hit: true },
    { text: text.slice(index + key.length), hit: false },
  ].filter((part) => part.text);
}

/**
 * 切换选中；超出上限时提示
 * @param {string} value 型号
 */
function handleToggle(value: string): void {
  if (!props.selected.includes(value) && props.max && props.selected.length >= props.max) {
    showToast(`最多选择 ${props.max} 个型号`);
    return;
  }
  emit('toggle', value);
  if (!props.multiple) {
    emit('update:show', false);
  }
}
</script>

<style module lang="less">
.popup {
  display: flex;
  flex-direction: column;
  background: @gtm-fill-1;
}

.content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.loading {
  display: flex;
  justify-content: center;
  padding: 24px 0;
}

.list {
  margin: 0;
  padding: 0 16px;
  list-style: none;
}

// 结果项：高 44 / 底部分割线
.item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 44px;
  font-size: @gtm-font-14;
  color: @gtm-text-1;
  .hairline-bottom(@gtm-border-2);
}

.name {
  line-height: 22px;
}

// 命中的关键字：青色 / 字重 500
.hit {
  font-style: normal;
  font-weight: 500;
  color: @gtm-primary-5;
}

.check {
  color: @gtm-border-3;
}

.checked {
  color: @gtm-primary-5;
}

.footer {
  padding: 8px 16px calc(8px + env(safe-area-inset-bottom));
  background: @gtm-white;
}
</style>
